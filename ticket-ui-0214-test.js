/* P1（test-pay.html 專用，CÉON 12/05）：購票改用綠界「站內付 2.0」——付款面板從畫面下方滑上來，刷卡欄位在 App 裡（綠界 SDK 畫的，卡號不經過我們）；
   只有 3D 驗證那一頁是銀行的、會整頁跳過去再回來。測試後台 m111 起支援，接的是綠界測試環境（不會真的扣款）。其他付款（周邊、卡包、寫信）還是跳綠界頁。 */
/* B283T-local: B282 preserved. SHOP summary now shows date, venue and capacity before sales. */
/* B282T：還沒開賣時不公布票種詳情與票價（拿掉「查看票券詳情」、詳情視窗也不開）；開賣後自動恢復。 */
/* B281T（只給 test.html 用的測試檔，b255／t280 原檔不動）：CHANCE 生日會票券頁改成 LA 版（照 10/21 示意圖）；樣式與字型／紙張素材在 ticket-la-t281.css（只有本檔載入）。
   購票、排隊、詳情、我的票都沿用原本功能；日期、時間、場地、價格、販售狀態都讀 /ticket/events。 */
/* B309T（只給 test.html 用的測試檔；t284-local 原檔不動）：SHOP 首頁「購買周邊」圖可換（SHOP_HOME_FEATURE）；周邊列表（卡包＋寫給 Chance 的信），信先隱藏（LETTERS_CFG.on=false，預覽用 ?letters=1）。
   B280T（只給 test.html 用的測試檔，b255 原檔不動）：01 周邊首頁維持原版（你的收藏），按「立即購買」→ 02 商品詳情 → 03 確認結帳（B279T 版）；
   卡包付款改成受控請求（作廢晚回、15 秒逾時、不自動重送）。商品、價格、運費、收件欄位、送出內容都沿用 /shop/items 與原本 /shop/draft → /ecpay/create */
/* B255T：購票頁尚未開賣時，日期／時間／地點改成大字放回 hero 下方（10/19 CÉON 手機實測要求）
/* B254T：卡包海外運費統一 150（後端給）＋可選「12/27 生日會現場領取」免運
/* B253T：排隊文案改「提前 24 小時收到購買通知，可以先買」（10/19）
/* B251T：B250T ＋ 票券「開賣提醒」改成「提前排隊」（email 領號碼，後端 the-sky-shop /queue） */
/* B250T：ticket-ui-shop-b225.js ＋ 票券尚未開賣精簡顯示 ＋ 購買周邊（CHANCE 官方卡包） */
/* ticket-ui.js v7 — THE SKY COLLECTION：三票種＋退票＋確認卡＋付款回票夾＋加入票券＋PhotoPass */
/*! QRious v4.0.2 | (C) 2017 Alasdair Mercer | GPL v3 License
Based on jsqrencode | (C) 2010 tz@execpc.com | GPL v3 License
*/

/* ════════════════════════════════════════════════════════
   ✏️ SHOP 首頁文字設定（直接改這裡，不用動下面程式）
   活動名稱／日期／票價／席次 從 Worker 場次資料即時讀，不在這改
   ════════════════════════════════════════════════════════ */
var SHOP_TEXT = {
  brand:     "\u00a0",   /* B452T（CÉON 11/07）：舊小字拿掉，留空行讓版面位置不變 */
  title:     "你的收藏",
  subtitle:  "\u00a0",
  sideEn:    ["\u00a0","\u00a0","\u00a0","\u00a0","\u00a0"],
  sideZh:    "收藏不只是擁有｜而是與你的時間並肩。",
  higher:    ["A","HIGHER","VERSION","OF","US"],
  secTickets:"01 / TICKETS",
  secMerch:  "02 / MERCH",
  merchTitle:"購買周邊",
  goTickets: "立即購票",
  goRemind:  "即將開賣 · 先登入",
  goSoldOut: "已售完",
  goMerch:   "立即購買",
  assets: {
    portrait:  "shop-assets/portrait.jpg",
    signature: "shop-assets/signature.png",
    logo:      "shop-assets/ts-logo.png",
    merch:     "shop-assets/merch-cards.jpg"
  }
};
/* ════ B309T：SHOP 首頁「02 購買周邊」主打（隨時可換）════
   img 填圖片路徑就換圖（例 "shop-assets/feature-letters.jpg"）；title／line 填字就換字。
   全部留空＝跟現在一樣（卡包圖、名稱、價格由後台 /shop/items 提供）。 */
var SHOP_HOME_FEATURE = { img: "", title: "", line: "" };
/* B312T：信開放時，首頁「購買周邊」主打換成信（圖、介紹、按鈕）；信關掉就自動回到卡包 */
var SHOP_HOME_LETTERS = { img: "shop-assets/feature-letters.svg", title: "寫給 Chance 的信", desc: "每月只收二十封，月底前他會親自讀完。", line: "NT$99 · 每人每月一封", cta: "寫一封信" };
/* ════ B309T：寫給 Chance 的信 ════
   on:false＝隱藏（粉絲看不到，點「購買周邊」直接進卡包，跟現在一樣）。開賣時改 true。
   預覽：test.html?letters=1 才看得到（不記住）。目前是 Demo：模擬付款與寄送，不會收費。 */
/* ════ B310T：SHOP 首頁「01 生日會票券」區塊顯示開關（只在 test.html）════
   false＝先藏起來，只留周邊；要恢復改 true。預覽票券：test.html?tickets=1 */
var SHOP_SHOW_TICKETS = true;   /* B311T：test.html 重新打開票券 */
function ticketsVisible() { return !!SHOP_SHOW_TICKETS || /[?&]tickets=1(&|$)/.test(location.search); }
var LETTERS_CFG = { on: true, demo: false,   /* B501T（CÉON 11/11）：測試站接上真的收信（測試後台 /letters/*）；正式站還沒有 */   /* B311T：test.html 直接顯示信（仍是 Demo）；轉正前要確認後台好了再開 */ src: "letters/dear-chance-demo.html?embed=1&v=b3d4440e7b26", price: 99, quota: 20 };
function lettersVisible() { return !!LETTERS_CFG.on || /[?&]letters=1(&|$)/.test(location.search); }

!function(t,e){"object"==typeof exports&&"undefined"!=typeof module?module.exports=e():"function"==typeof define&&define.amd?define(e):t.QRious=e()}(this,function(){"use strict";function t(t,e){var n;return"function"==typeof Object.create?n=Object.create(t):(s.prototype=t,n=new s,s.prototype=null),e&&i(!0,n,e),n}function e(e,n,s,r){var o=this;return"string"!=typeof e&&(r=s,s=n,n=e,e=null),"function"!=typeof n&&(r=s,s=n,n=function(){return o.apply(this,arguments)}),i(!1,n,o,r),n.prototype=t(o.prototype,s),n.prototype.constructor=n,n.class_=e||o.class_,n.super_=o,n}function i(t,e,i){for(var n,s,a=0,h=(i=o.call(arguments,2)).length;a<h;a++){s=i[a];for(n in s)t&&!r.call(s,n)||(e[n]=s[n])}}function n(){}var s=function(){},r=Object.prototype.hasOwnProperty,o=Array.prototype.slice,a=e;n.class_="Nevis",n.super_=Object,n.extend=a;var h=n,f=h.extend(function(t,e,i){this.qrious=t,this.element=e,this.element.qrious=t,this.enabled=Boolean(i)},{draw:function(t){},getElement:function(){return this.enabled||(this.enabled=!0,this.render()),this.element},getModuleSize:function(t){var e=this.qrious,i=e.padding||0,n=Math.floor((e.size-2*i)/t.width);return Math.max(1,n)},getOffset:function(t){var e=this.qrious,i=e.padding;if(null!=i)return i;var n=this.getModuleSize(t),s=Math.floor((e.size-n*t.width)/2);return Math.max(0,s)},render:function(t){this.enabled&&(this.resize(),this.reset(),this.draw(t))},reset:function(){},resize:function(){}}),c=f.extend({draw:function(t){var e,i,n=this.qrious,s=this.getModuleSize(t),r=this.getOffset(t),o=this.element.getContext("2d");for(o.fillStyle=n.foreground,o.globalAlpha=n.foregroundAlpha,e=0;e<t.width;e++)for(i=0;i<t.width;i++)t.buffer[i*t.width+e]&&o.fillRect(s*e+r,s*i+r,s,s)},reset:function(){var t=this.qrious,e=this.element.getContext("2d"),i=t.size;e.lineWidth=1,e.clearRect(0,0,i,i),e.fillStyle=t.background,e.globalAlpha=t.backgroundAlpha,e.fillRect(0,0,i,i)},resize:function(){var t=this.element;t.width=t.height=this.qrious.size}}),u=h.extend(null,{BLOCK:[0,11,15,19,23,27,31,16,18,20,22,24,26,28,20,22,24,24,26,28,28,22,24,24,26,26,28,28,24,24,26,26,26,28,28,24,26,26,26,28,28]}),l=h.extend(null,{BLOCKS:[1,0,19,7,1,0,16,10,1,0,13,13,1,0,9,17,1,0,34,10,1,0,28,16,1,0,22,22,1,0,16,28,1,0,55,15,1,0,44,26,2,0,17,18,2,0,13,22,1,0,80,20,2,0,32,18,2,0,24,26,4,0,9,16,1,0,108,26,2,0,43,24,2,2,15,18,2,2,11,22,2,0,68,18,4,0,27,16,4,0,19,24,4,0,15,28,2,0,78,20,4,0,31,18,2,4,14,18,4,1,13,26,2,0,97,24,2,2,38,22,4,2,18,22,4,2,14,26,2,0,116,30,3,2,36,22,4,4,16,20,4,4,12,24,2,2,68,18,4,1,43,26,6,2,19,24,6,2,15,28,4,0,81,20,1,4,50,30,4,4,22,28,3,8,12,24,2,2,92,24,6,2,36,22,4,6,20,26,7,4,14,28,4,0,107,26,8,1,37,22,8,4,20,24,12,4,11,22,3,1,115,30,4,5,40,24,11,5,16,20,11,5,12,24,5,1,87,22,5,5,41,24,5,7,24,30,11,7,12,24,5,1,98,24,7,3,45,28,15,2,19,24,3,13,15,30,1,5,107,28,10,1,46,28,1,15,22,28,2,17,14,28,5,1,120,30,9,4,43,26,17,1,22,28,2,19,14,28,3,4,113,28,3,11,44,26,17,4,21,26,9,16,13,26,3,5,107,28,3,13,41,26,15,5,24,30,15,10,15,28,4,4,116,28,17,0,42,26,17,6,22,28,19,6,16,30,2,7,111,28,17,0,46,28,7,16,24,30,34,0,13,24,4,5,121,30,4,14,47,28,11,14,24,30,16,14,15,30,6,4,117,30,6,14,45,28,11,16,24,30,30,2,16,30,8,4,106,26,8,13,47,28,7,22,24,30,22,13,15,30,10,2,114,28,19,4,46,28,28,6,22,28,33,4,16,30,8,4,122,30,22,3,45,28,8,26,23,30,12,28,15,30,3,10,117,30,3,23,45,28,4,31,24,30,11,31,15,30,7,7,116,30,21,7,45,28,1,37,23,30,19,26,15,30,5,10,115,30,19,10,47,28,15,25,24,30,23,25,15,30,13,3,115,30,2,29,46,28,42,1,24,30,23,28,15,30,17,0,115,30,10,23,46,28,10,35,24,30,19,35,15,30,17,1,115,30,14,21,46,28,29,19,24,30,11,46,15,30,13,6,115,30,14,23,46,28,44,7,24,30,59,1,16,30,12,7,121,30,12,26,47,28,39,14,24,30,22,41,15,30,6,14,121,30,6,34,47,28,46,10,24,30,2,64,15,30,17,4,122,30,29,14,46,28,49,10,24,30,24,46,15,30,4,18,122,30,13,32,46,28,48,14,24,30,42,32,15,30,20,4,117,30,40,7,47,28,43,22,24,30,10,67,15,30,19,6,118,30,18,31,47,28,34,34,24,30,20,61,15,30],FINAL_FORMAT:[30660,29427,32170,30877,26159,25368,27713,26998,21522,20773,24188,23371,17913,16590,20375,19104,13663,12392,16177,14854,9396,8579,11994,11245,5769,5054,7399,6608,1890,597,3340,2107],LEVELS:{L:1,M:2,Q:3,H:4}}),_=h.extend(null,{EXPONENT:[1,2,4,8,16,32,64,128,29,58,116,232,205,135,19,38,76,152,45,90,180,117,234,201,143,3,6,12,24,48,96,192,157,39,78,156,37,74,148,53,106,212,181,119,238,193,159,35,70,140,5,10,20,40,80,160,93,186,105,210,185,111,222,161,95,190,97,194,153,47,94,188,101,202,137,15,30,60,120,240,253,231,211,187,107,214,177,127,254,225,223,163,91,182,113,226,217,175,67,134,17,34,68,136,13,26,52,104,208,189,103,206,129,31,62,124,248,237,199,147,59,118,236,197,151,51,102,204,133,23,46,92,184,109,218,169,79,158,33,66,132,21,42,84,168,77,154,41,82,164,85,170,73,146,57,114,228,213,183,115,230,209,191,99,198,145,63,126,252,229,215,179,123,246,241,255,227,219,171,75,150,49,98,196,149,55,110,220,165,87,174,65,130,25,50,100,200,141,7,14,28,56,112,224,221,167,83,166,81,162,89,178,121,242,249,239,195,155,43,86,172,69,138,9,18,36,72,144,61,122,244,245,247,243,251,235,203,139,11,22,44,88,176,125,250,233,207,131,27,54,108,216,173,71,142,0],LOG:[255,0,1,25,2,50,26,198,3,223,51,238,27,104,199,75,4,100,224,14,52,141,239,129,28,193,105,248,200,8,76,113,5,138,101,47,225,36,15,33,53,147,142,218,240,18,130,69,29,181,194,125,106,39,249,185,201,154,9,120,77,228,114,166,6,191,139,98,102,221,48,253,226,152,37,179,16,145,34,136,54,208,148,206,143,150,219,189,241,210,19,92,131,56,70,64,30,66,182,163,195,72,126,110,107,58,40,84,250,133,186,61,202,94,155,159,10,21,121,43,78,212,229,172,115,243,167,87,7,112,192,247,140,128,99,13,103,74,222,237,49,197,254,24,227,165,153,119,38,184,180,124,17,68,146,217,35,32,137,46,55,63,209,91,149,188,207,205,144,135,151,178,220,252,190,97,242,86,211,171,20,42,93,158,132,60,57,83,71,109,65,162,31,45,67,216,183,123,164,118,196,23,73,236,127,12,111,246,108,161,59,82,41,157,85,170,251,96,134,177,187,204,62,90,203,89,95,176,156,169,160,81,11,245,22,235,122,117,44,215,79,174,213,233,230,231,173,232,116,214,244,234,168,80,88,175]}),d=h.extend(null,{BLOCK:[3220,1468,2713,1235,3062,1890,2119,1549,2344,2936,1117,2583,1330,2470,1667,2249,2028,3780,481,4011,142,3098,831,3445,592,2517,1776,2234,1951,2827,1070,2660,1345,3177]}),v=h.extend(function(t){var e,i,n,s,r,o=t.value.length;for(this._badness=[],this._level=l.LEVELS[t.level],this._polynomial=[],this._value=t.value,this._version=0,this._stringBuffer=[];this._version<40&&(this._version++,n=4*(this._level-1)+16*(this._version-1),s=l.BLOCKS[n++],r=l.BLOCKS[n++],e=l.BLOCKS[n++],i=l.BLOCKS[n],n=e*(s+r)+r-3+(this._version<=9),!(o<=n)););this._dataBlock=e,this._eccBlock=i,this._neccBlock1=s,this._neccBlock2=r;var a=this.width=17+4*this._version;this.buffer=v._createArray(a*a),this._ecc=v._createArray(e+(e+i)*(s+r)+r),this._mask=v._createArray((a*(a+1)+1)/2),this._insertFinders(),this._insertAlignments(),this.buffer[8+a*(a-8)]=1,this._insertTimingGap(),this._reverseMask(),this._insertTimingRowAndColumn(),this._insertVersion(),this._syncMask(),this._convertBitStream(o),this._calculatePolynomial(),this._appendEccToData(),this._interleaveBlocks(),this._pack(),this._finish()},{_addAlignment:function(t,e){var i,n=this.buffer,s=this.width;for(n[t+s*e]=1,i=-2;i<2;i++)n[t+i+s*(e-2)]=1,n[t-2+s*(e+i+1)]=1,n[t+2+s*(e+i)]=1,n[t+i+1+s*(e+2)]=1;for(i=0;i<2;i++)this._setMask(t-1,e+i),this._setMask(t+1,e-i),this._setMask(t-i,e-1),this._setMask(t+i,e+1)},_appendData:function(t,e,i,n){var s,r,o,a=this._polynomial,h=this._stringBuffer;for(r=0;r<n;r++)h[i+r]=0;for(r=0;r<e;r++){if(255!==(s=_.LOG[h[t+r]^h[i]]))for(o=1;o<n;o++)h[i+o-1]=h[i+o]^_.EXPONENT[v._modN(s+a[n-o])];else for(o=i;o<i+n;o++)h[o]=h[o+1];h[i+n-1]=255===s?0:_.EXPONENT[v._modN(s+a[0])]}},_appendEccToData:function(){var t,e=0,i=this._dataBlock,n=this._calculateMaxLength(),s=this._eccBlock;for(t=0;t<this._neccBlock1;t++)this._appendData(e,i,n,s),e+=i,n+=s;for(t=0;t<this._neccBlock2;t++)this._appendData(e,i+1,n,s),e+=i+1,n+=s},_applyMask:function(t){var e,i,n,s,r=this.buffer,o=this.width;switch(t){case 0:for(s=0;s<o;s++)for(n=0;n<o;n++)n+s&1||this._isMasked(n,s)||(r[n+s*o]^=1);break;case 1:for(s=0;s<o;s++)for(n=0;n<o;n++)1&s||this._isMasked(n,s)||(r[n+s*o]^=1);break;case 2:for(s=0;s<o;s++)for(e=0,n=0;n<o;n++,e++)3===e&&(e=0),e||this._isMasked(n,s)||(r[n+s*o]^=1);break;case 3:for(i=0,s=0;s<o;s++,i++)for(3===i&&(i=0),e=i,n=0;n<o;n++,e++)3===e&&(e=0),e||this._isMasked(n,s)||(r[n+s*o]^=1);break;case 4:for(s=0;s<o;s++)for(e=0,i=s>>1&1,n=0;n<o;n++,e++)3===e&&(e=0,i=!i),i||this._isMasked(n,s)||(r[n+s*o]^=1);break;case 5:for(i=0,s=0;s<o;s++,i++)for(3===i&&(i=0),e=0,n=0;n<o;n++,e++)3===e&&(e=0),(n&s&1)+!(!e|!i)||this._isMasked(n,s)||(r[n+s*o]^=1);break;case 6:for(i=0,s=0;s<o;s++,i++)for(3===i&&(i=0),e=0,n=0;n<o;n++,e++)3===e&&(e=0),(n&s&1)+(e&&e===i)&1||this._isMasked(n,s)||(r[n+s*o]^=1);break;case 7:for(i=0,s=0;s<o;s++,i++)for(3===i&&(i=0),e=0,n=0;n<o;n++,e++)3===e&&(e=0),(e&&e===i)+(n+s&1)&1||this._isMasked(n,s)||(r[n+s*o]^=1)}},_calculateMaxLength:function(){return this._dataBlock*(this._neccBlock1+this._neccBlock2)+this._neccBlock2},_calculatePolynomial:function(){var t,e,i=this._eccBlock,n=this._polynomial;for(n[0]=1,t=0;t<i;t++){for(n[t+1]=1,e=t;e>0;e--)n[e]=n[e]?n[e-1]^_.EXPONENT[v._modN(_.LOG[n[e]]+t)]:n[e-1];n[0]=_.EXPONENT[v._modN(_.LOG[n[0]]+t)]}for(t=0;t<=i;t++)n[t]=_.LOG[n[t]]},_checkBadness:function(){var t,e,i,n,s,r=0,o=this._badness,a=this.buffer,h=this.width;for(s=0;s<h-1;s++)for(n=0;n<h-1;n++)(a[n+h*s]&&a[n+1+h*s]&&a[n+h*(s+1)]&&a[n+1+h*(s+1)]||!(a[n+h*s]||a[n+1+h*s]||a[n+h*(s+1)]||a[n+1+h*(s+1)]))&&(r+=v.N2);var f=0;for(s=0;s<h;s++){for(i=0,o[0]=0,t=0,n=0;n<h;n++)t===(e=a[n+h*s])?o[i]++:o[++i]=1,f+=(t=e)?1:-1;r+=this._getBadness(i)}f<0&&(f=-f);var c=0,u=f;for(u+=u<<2,u<<=1;u>h*h;)u-=h*h,c++;for(r+=c*v.N4,n=0;n<h;n++){for(i=0,o[0]=0,t=0,s=0;s<h;s++)t===(e=a[n+h*s])?o[i]++:o[++i]=1,t=e;r+=this._getBadness(i)}return r},_convertBitStream:function(t){var e,i,n=this._ecc,s=this._version;for(i=0;i<t;i++)n[i]=this._value.charCodeAt(i);var r=this._stringBuffer=n.slice(),o=this._calculateMaxLength();t>=o-2&&(t=o-2,s>9&&t--);var a=t;if(s>9){for(r[a+2]=0,r[a+3]=0;a--;)e=r[a],r[a+3]|=255&e<<4,r[a+2]=e>>4;r[2]|=255&t<<4,r[1]=t>>4,r[0]=64|t>>12}else{for(r[a+1]=0,r[a+2]=0;a--;)e=r[a],r[a+2]|=255&e<<4,r[a+1]=e>>4;r[1]|=255&t<<4,r[0]=64|t>>4}for(a=t+3-(s<10);a<o;)r[a++]=236,r[a++]=17},_getBadness:function(t){var e,i=0,n=this._badness;for(e=0;e<=t;e++)n[e]>=5&&(i+=v.N1+n[e]-5);for(e=3;e<t-1;e+=2)n[e-2]===n[e+2]&&n[e+2]===n[e-1]&&n[e-1]===n[e+1]&&3*n[e-1]===n[e]&&(0===n[e-3]||e+3>t||3*n[e-3]>=4*n[e]||3*n[e+3]>=4*n[e])&&(i+=v.N3);return i},_finish:function(){this._stringBuffer=this.buffer.slice();var t,e,i=0,n=3e4;for(e=0;e<8&&(this._applyMask(e),(t=this._checkBadness())<n&&(n=t,i=e),7!==i);e++)this.buffer=this._stringBuffer.slice();i!==e&&this._applyMask(i),n=l.FINAL_FORMAT[i+(this._level-1<<3)];var s=this.buffer,r=this.width;for(e=0;e<8;e++,n>>=1)1&n&&(s[r-1-e+8*r]=1,e<6?s[8+r*e]=1:s[8+r*(e+1)]=1);for(e=0;e<7;e++,n>>=1)1&n&&(s[8+r*(r-7+e)]=1,e?s[6-e+8*r]=1:s[7+8*r]=1)},_interleaveBlocks:function(){var t,e,i=this._dataBlock,n=this._ecc,s=this._eccBlock,r=0,o=this._calculateMaxLength(),a=this._neccBlock1,h=this._neccBlock2,f=this._stringBuffer;for(t=0;t<i;t++){for(e=0;e<a;e++)n[r++]=f[t+e*i];for(e=0;e<h;e++)n[r++]=f[a*i+t+e*(i+1)]}for(e=0;e<h;e++)n[r++]=f[a*i+t+e*(i+1)];for(t=0;t<s;t++)for(e=0;e<a+h;e++)n[r++]=f[o+t+e*s];this._stringBuffer=n},_insertAlignments:function(){var t,e,i,n=this._version,s=this.width;if(n>1)for(t=u.BLOCK[n],i=s-7;;){for(e=s-7;e>t-3&&(this._addAlignment(e,i),!(e<t));)e-=t;if(i<=t+9)break;i-=t,this._addAlignment(6,i),this._addAlignment(i,6)}},_insertFinders:function(){var t,e,i,n,s=this.buffer,r=this.width;for(t=0;t<3;t++){for(e=0,n=0,1===t&&(e=r-7),2===t&&(n=r-7),s[n+3+r*(e+3)]=1,i=0;i<6;i++)s[n+i+r*e]=1,s[n+r*(e+i+1)]=1,s[n+6+r*(e+i)]=1,s[n+i+1+r*(e+6)]=1;for(i=1;i<5;i++)this._setMask(n+i,e+1),this._setMask(n+1,e+i+1),this._setMask(n+5,e+i),this._setMask(n+i+1,e+5);for(i=2;i<4;i++)s[n+i+r*(e+2)]=1,s[n+2+r*(e+i+1)]=1,s[n+4+r*(e+i)]=1,s[n+i+1+r*(e+4)]=1}},_insertTimingGap:function(){var t,e,i=this.width;for(e=0;e<7;e++)this._setMask(7,e),this._setMask(i-8,e),this._setMask(7,e+i-7);for(t=0;t<8;t++)this._setMask(t,7),this._setMask(t+i-8,7),this._setMask(t,i-8)},_insertTimingRowAndColumn:function(){var t,e=this.buffer,i=this.width;for(t=0;t<i-14;t++)1&t?(this._setMask(8+t,6),this._setMask(6,8+t)):(e[8+t+6*i]=1,e[6+i*(8+t)]=1)},_insertVersion:function(){var t,e,i,n,s=this.buffer,r=this._version,o=this.width;if(r>6)for(t=d.BLOCK[r-7],e=17,i=0;i<6;i++)for(n=0;n<3;n++,e--)1&(e>11?r>>e-12:t>>e)?(s[5-i+o*(2-n+o-11)]=1,s[2-n+o-11+o*(5-i)]=1):(this._setMask(5-i,2-n+o-11),this._setMask(2-n+o-11,5-i))},_isMasked:function(t,e){var i=v._getMaskBit(t,e);return 1===this._mask[i]},_pack:function(){var t,e,i,n=1,s=1,r=this.width,o=r-1,a=r-1,h=(this._dataBlock+this._eccBlock)*(this._neccBlock1+this._neccBlock2)+this._neccBlock2;for(e=0;e<h;e++)for(t=this._stringBuffer[e],i=0;i<8;i++,t<<=1){128&t&&(this.buffer[o+r*a]=1);do{s?o--:(o++,n?0!==a?a--:(n=!n,6===(o-=2)&&(o--,a=9)):a!==r-1?a++:(n=!n,6===(o-=2)&&(o--,a-=8))),s=!s}while(this._isMasked(o,a))}},_reverseMask:function(){var t,e,i=this.width;for(t=0;t<9;t++)this._setMask(t,8);for(t=0;t<8;t++)this._setMask(t+i-8,8),this._setMask(8,t);for(e=0;e<7;e++)this._setMask(8,e+i-7)},_setMask:function(t,e){var i=v._getMaskBit(t,e);this._mask[i]=1},_syncMask:function(){var t,e,i=this.width;for(e=0;e<i;e++)for(t=0;t<=e;t++)this.buffer[t+i*e]&&this._setMask(t,e)}},{_createArray:function(t){var e,i=[];for(e=0;e<t;e++)i[e]=0;return i},_getMaskBit:function(t,e){var i;return t>e&&(i=t,t=e,e=i),i=e,i+=e*e,i>>=1,i+=t},_modN:function(t){for(;t>=255;)t=((t-=255)>>8)+(255&t);return t},N1:3,N2:3,N3:40,N4:10}),p=v,m=f.extend({draw:function(){this.element.src=this.qrious.toDataURL()},reset:function(){this.element.src=""},resize:function(){var t=this.element;t.width=t.height=this.qrious.size}}),g=h.extend(function(t,e,i,n){this.name=t,this.modifiable=Boolean(e),this.defaultValue=i,this._valueTransformer=n},{transform:function(t){var e=this._valueTransformer;return"function"==typeof e?e(t,this):t}}),k=h.extend(null,{abs:function(t){return null!=t?Math.abs(t):null},hasOwn:function(t,e){return Object.prototype.hasOwnProperty.call(t,e)},noop:function(){},toUpperCase:function(t){return null!=t?t.toUpperCase():null}}),w=h.extend(function(t){this.options={},t.forEach(function(t){this.options[t.name]=t},this)},{exists:function(t){return null!=this.options[t]},get:function(t,e){return w._get(this.options[t],e)},getAll:function(t){var e,i=this.options,n={};for(e in i)k.hasOwn(i,e)&&(n[e]=w._get(i[e],t));return n},init:function(t,e,i){"function"!=typeof i&&(i=k.noop);var n,s;for(n in this.options)k.hasOwn(this.options,n)&&(s=this.options[n],w._set(s,s.defaultValue,e),w._createAccessor(s,e,i));this._setAll(t,e,!0)},set:function(t,e,i){return this._set(t,e,i)},setAll:function(t,e){return this._setAll(t,e)},_set:function(t,e,i,n){var s=this.options[t];if(!s)throw new Error("Invalid option: "+t);if(!s.modifiable&&!n)throw new Error("Option cannot be modified: "+t);return w._set(s,e,i)},_setAll:function(t,e,i){if(!t)return!1;var n,s=!1;for(n in t)k.hasOwn(t,n)&&this._set(n,t[n],e,i)&&(s=!0);return s}},{_createAccessor:function(t,e,i){var n={get:function(){return w._get(t,e)}};t.modifiable&&(n.set=function(n){w._set(t,n,e)&&i(n,t)}),Object.defineProperty(e,t.name,n)},_get:function(t,e){return e["_"+t.name]},_set:function(t,e,i){var n="_"+t.name,s=i[n],r=t.transform(null!=e?e:t.defaultValue);return i[n]=r,r!==s}}),M=w,b=h.extend(function(){this._services={}},{getService:function(t){var e=this._services[t];if(!e)throw new Error("Service is not being managed with name: "+t);return e},setService:function(t,e){if(this._services[t])throw new Error("Service is already managed with name: "+t);e&&(this._services[t]=e)}}),B=new M([new g("background",!0,"white"),new g("backgroundAlpha",!0,1,k.abs),new g("element"),new g("foreground",!0,"black"),new g("foregroundAlpha",!0,1,k.abs),new g("level",!0,"L",k.toUpperCase),new g("mime",!0,"image/png"),new g("padding",!0,null,k.abs),new g("size",!0,100,k.abs),new g("value",!0,"")]),y=new b,O=h.extend(function(t){B.init(t,this,this.update.bind(this));var e=B.get("element",this),i=y.getService("element"),n=e&&i.isCanvas(e)?e:i.createCanvas(),s=e&&i.isImage(e)?e:i.createImage();this._canvasRenderer=new c(this,n,!0),this._imageRenderer=new m(this,s,s===e),this.update()},{get:function(){return B.getAll(this)},set:function(t){B.setAll(t,this)&&this.update()},toDataURL:function(t){return this.canvas.toDataURL(t||this.mime)},update:function(){var t=new p({level:this.level,value:this.value});this._canvasRenderer.render(t),this._imageRenderer.render(t)}},{use:function(t){y.setService(t.getName(),t)}});Object.defineProperties(O.prototype,{canvas:{get:function(){return this._canvasRenderer.getElement()}},image:{get:function(){return this._imageRenderer.getElement()}}});var A=O,L=h.extend({getName:function(){}}).extend({createCanvas:function(){},createImage:function(){},getName:function(){return"element"},isCanvas:function(t){},isImage:function(t){}}).extend({createCanvas:function(){return document.createElement("canvas")},createImage:function(){return document.createElement("img")},isCanvas:function(t){return t instanceof HTMLCanvasElement},isImage:function(t){return t instanceof HTMLImageElement}});return A.use(new L),A});

//# sourceMappingURL=qrious.min.js.map
/* =====================================================================
 * THE SKY COLLECTION — 收藏分頁模組  ticket-ui.js  v3 (B188T)
 * ---------------------------------------------------------------------
 * 只加不改：test.html / index.html 只要在 </body> 前加一行
 *   <script src="ticket-ui.js?v=3" defer></script>
 * 它把 SHOP 分頁改成三層：收藏首頁（兩張卡）→ 票夾（一場活動一張卡）／周邊收藏櫃 → 入場票／收藏詳情。
 * 原本的商店列表（#merch-list）隱藏；票收進票夾、商品收進周邊。購買沿用 app 原本的按鈕。
 *
 * 流程：買（綠界）→ 票在 app（綁 email）→ 轉讓（QR/連結）→ 掃碼進場 → 票根留著
 * 身分：已解鎖粉絲用 localStorage 的 email+解鎖碼自動登入；其他人 email+驗證碼。
 * ?tkdemo=1 → 不打伺服器，用假資料看畫面。
 * ===================================================================== */
(function () {
  "use strict";
  /* SV1（CÉON 12/13「外面的那個顯示是對的，但是要把字放在中間」）：SHOP 生日會卡片的「已售完」字放中間。
     這顆平常是「立即購票｜價格」（左右分開），售完只剩一段字就靠左了。購票流程裡暫時灰掉的「選擇票種」「確認座位」沒動 */
  (function () {
    if (document.getElementById("sv1-center")) return;
    var st = document.createElement("style"); st.id = "sv1-center";
    st.textContent = "html[data-cta-style] .sv3 .sv3-go.sv3-buy.sv3-sold,.sv3 .sv3-go.sv3-buy.sv3-sold{justify-content:center!important}";
    (document.head || document.documentElement).appendChild(st);
  })();
  /* B528T（mobile-native：在 iPhone 模擬器實測，iPhone Safari 從綠界按上一頁回來，結帳頁的捲動位置會被歸零〔離開時 484、回來 0〕，桌機 Chrome 不會）
     英文版：離開時記住結帳頁捲到哪，回來第一時間放回去。這段要最早登記，才會在其他「回來就重畫」的程式之前跑 */
  (function () {
    var keep = null, co = function () { return document.querySelector('.tk-layer[data-layer="checkout"]'); };
    window.addEventListener("pagehide", function () { var L = co(); keep = L && L.scrollTop > 0 ? L.scrollTop : null; });
    window.addEventListener("pageshow", function (e) { if (!e.persisted || keep == null) { keep = null; return; } var L = co(), y = keep; keep = null; if (L && L.scrollTop < 2) { L.scrollTop = y; requestAnimationFrame(function () { if (L.isConnected && L.scrollTop < 2) L.scrollTop = y; }); } });
  })();
  /* B347T：?tkapi=test 切到測試 Worker（記在這台手機，付款回站也沿用；?tkapi=prod 切回）。
     B353T：CÉON 10/30——這支 JS 只有 test.html 載入，預設改成連測試 Worker；要連正式後台才需要開一次 ?tkapi=prod */
  var TKAPI = "test";   /* test-0214.html 專用：只連測試後台，檔案裡沒有正式後台的網址 */
  var C = {
    api: location.hostname === "localhost" ? location.origin + "/tkapi" : "https://the-sky-ost-api-test.anthonywen0693.workers.dev",   // P1：本機模擬器測試時經過本機轉接（測試後台不收 localhost）
    unlockKeys: ["album-the-sky:unlock", "album-the-sky:feedpass"],
    merchKey: "album-the-sky:merch",
    mount: "#screen-merch", before: "#merch-list",
    merchNavSel: '.navbtn[data-screen="merch"]',
    navSel: { player: '.navbtn[data-screen="player"]', mood: '.navbtn[data-screen="mood"]', merch: '.navbtn[data-screen="merch"]', purchase: '.navbtn[data-screen="purchase"]' },
    demo: /[?&]tkdemo=1/.test(location.search),
    pollMs: 5000,
    base: (function () { try { var sc = document.currentScript && document.currentScript.src; return sc ? sc.replace(/[^\/]*$/, "") : ""; } catch (e) { return ""; } })(),   // tk-scan.js 跟 ticket-ui.js 放一起
    scanFile: "tk-scan.js?v=2",
    terms: "演出日前 10 日前可申請退票，酌收票面金額 10% 手續費；演出日前 10 日內不接受退換票，可在「我的票」轉讓給朋友；活動取消或其他不可歸責於消費者的情形，全額退款、不收手續費。",   // B590（CÉON 11/22 轉正）：退票期限 20 日 → 10 日（文化部方案一），10 日內不退、可轉讓   // B352T：CÉON 10/30 採用的退票草稿（文化部規範適用性、截止日算法、例外情況待核實；只放隔離測試候選）   // TODO 退換票條款待 CÉON 定案
  };
  var K = { sess: TKAPI === "test" ? "tk:session-test" : "tk:session", email: "tk:email" };
  var TMAIL = "";   // B354T 測試後台只寄「信箱名＋數字」的提示 → B402T（CÉON 11/03）：測試後台已開放所有 Email，不再提示
  var BOOT_QS = location.search;   // B354T：開頁時的網址參數（付款回站判斷用，replaceState 之前先記下）   // 測試後台的登入另外存，不混用
  if (TKAPI === "test") { try { var tb = document.createElement("div"); tb.id = "tk-test-banner"; tb.innerHTML = '<span>測試版</span><button type="button" id="tk-test-reset">重新測試</button>'; tb.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:env(safe-area-inset-top,0);z-index:99999;display:flex;align-items:center;gap:10px;white-space:nowrap;background:#7a1f1f;color:#fff;font:600 14px/1.3 -apple-system,sans-serif;padding:5px 5px 5px 12px;border-radius:0 0 10px 10px;pointer-events:none"; tb.querySelector("button").style.cssText = "font:700 14px/1 -apple-system,sans-serif;color:#7a1f1f;background:#fff;border:0;border-radius:8px;padding:8px 10px;min-height:34px;pointer-events:auto";   /* B552T：測試條的字不擋點擊（窄手機上會蓋到返回鍵右邊），只有「重新測試」按得到 */ tb.querySelector("button").addEventListener("click", function () { testReset(); }); (document.body || document.documentElement).appendChild(tb); } catch (e) {} }   /* B359T：測試條改一行，加「重新測試」 */
  var S = { session: null, email: "", tickets: [], events: [], photopass: [], loading: false, lastFetch: 0, pollTimer: null, cdTimer: null, transfer: null,
            layers: [], sel: null, tab: "up", detail: null, addTab: "cam" };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function fmt(iso) { var d = new Date(iso); if (isNaN(d)) return ""; var t = new Date(d.getTime() + 8 * 3600e3); var w = "日一二三四五六"[t.getUTCDay()]; return (t.getUTCMonth() + 1) + "/" + t.getUTCDate() + "（" + w + "）" + ("0" + t.getUTCHours()).slice(-2) + ":" + ("0" + t.getUTCMinutes()).slice(-2); }
  function fmtT(iso) { var d = new Date(iso); if (isNaN(d)) return ""; var t = new Date(d.getTime() + 8 * 3600e3); return (t.getUTCMonth() + 1) + "/" + t.getUTCDate() + " " + ("0" + t.getUTCHours()).slice(-2) + ":" + ("0" + t.getUTCMinutes()).slice(-2); }
  function hap(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  /* Short confirmation sound. Browsers may block autoplay after returning from payment. */
  function merchSuccessSound() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var ctx = new A(), closing = false;
      function closeSound() {
        if (closing || ctx.state === "closed") return;
        closing = true;
        try { var job = ctx.close(); if (job && job.catch) job.catch(function () {}); } catch (e) {}
      }
      function play() {
        if (ctx.state !== "running") { closeSound(); return; }
        var now = ctx.currentTime;
        [659.25, 880].forEach(function (hz, i) {
          var o = ctx.createOscillator(), g = ctx.createGain(), t = now + i * .13;
          o.type = "sine"; o.frequency.value = hz; g.gain.setValueAtTime(.0001, t);
          g.gain.exponentialRampToValueAtTime(.035, t + .025);
          g.gain.exponentialRampToValueAtTime(.0001, t + .23);
          o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + .24);
        });
        setTimeout(function () { closeSound(); }, 650);
      }
      if (ctx.state === "suspended") {
        var p = ctx.resume(), timeout = setTimeout(function () { closeSound(); }, 1200);
        if (p && p.then) p.then(function () { clearTimeout(timeout); play(); }).catch(function () { clearTimeout(timeout); closeSound(); });
      }
      else play();
    } catch (e) {} // Success remains visible even when the device cannot play sound.
  }
  /* ---------- CSS ---------- */
  var CSS = "\
:root{--tkg:#d8bc80;--tkg2:#f1ddb0;--tki:#f3efe6;--tkm:#a89f92;--tkt:#f6f1e7}\
#screen-merch .page-titles,#merch-list{display:none!important}\
.tk,.tk-layer{color:var(--tkt);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue',Arial,sans-serif;-webkit-tap-highlight-color:transparent}\
.tk *,.tk-layer *{box-sizing:border-box}\
.tk{padding:calc(14px + env(safe-area-inset-top)) 16px 0}\
.tk-serif{font-family:var(--font-display,'Playfair Display'),Georgia,serif;font-weight:500}\
.tk-eyebrow,.aw-tw,.cb-k,.bd2>.k{display:none!important}.aw .tk-allqr{display:block;width:calc(100% - 32px);min-height:54px;margin:16px 16px 0;border-radius:999px;background:#d8bc80;color:#17130b;font:700 18px/1.2 -apple-system,\"PingFang TC\",sans-serif}.aw .tk-oneqr{font-size:16px}html .aw-back{min-height:44px}.aw .aw-more{font-size:16px;min-height:48px}.aw .tk-banner{font-size:16px;line-height:1.45}.aw .tk-banner .tk-chip{min-height:44px;padding:0 16px;font-size:16px}\
.tk-sheet .tk-box .tk-hint{font-size:16px}.tk-sheet .tk-btn{min-height:52px;font-size:17px}.tk-sheet .tk-count{margin:10px 0 2px;font-size:17px}.tk-sheet .tk-codebox span{font-size:16px;letter-spacing:.06em;text-transform:none}.tk-sheet .tk-trn{margin-top:20px}.tk-otpre{display:flex;justify-content:center;gap:26px;margin-top:4px}.tk-otpre[hidden]{display:none}.tk-otpre button{min-height:46px;padding:0 6px;border:0;background:none;color:inherit;font:inherit;font-size:17px;text-decoration:underline;text-underline-offset:4px;cursor:pointer}.tk-otpre button:disabled{opacity:.72;text-decoration:none}.tk-in[readonly]{opacity:.72}.tkw-in{margin:22px 0 14px}.tkw-in h2{margin:0;font-size:22px;line-height:1.4;color:#f3eee6}.tkw-in p{margin:6px 0 14px;font-size:17px;line-height:1.6;color:#c9c1b4}.tkw-in .tk-msg{font-size:16px!important;line-height:1.5}.tkw-add{margin-top:12px!important}.tkw-empty p{font-size:16px!important}.tk-trn{margin-top:14px!important}.tk-sum-mail,.tk-sum .merch-success-sound{font-size:16px!important;color:#c9c1b4!important}\
.tk-eyebrow{font-family:var(--font-label,'Bodoni Moda'),Georgia,serif;font-size:11px;letter-spacing:.3em;color:var(--tkg);text-transform:uppercase}\
.tk-h1{font-size:34px;line-height:1.15;letter-spacing:.06em;margin:10px 0 6px;color:#fff}\
.tk-sub{font-size:14px;color:rgba(255,255,255,.62);letter-spacing:.02em}\
.tk-top{display:flex;justify-content:space-between;align-items:flex-start;text-align:center}\
.tk-top>div{flex:1}.tk-top .tk-sp{flex:0 0 40px}\
.tk-prof{flex:0 0 40px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(216,188,128,.45);background:rgba(216,188,128,.08);color:var(--tkg);display:grid;place-items:center;font:600 14px/1 var(--font-label,serif);cursor:pointer;margin-top:-2px}\
.tk-ent{position:relative;display:block;width:100%;text-align:left;border:1px solid rgba(216,188,128,.22);border-radius:26px;padding:22px 20px;margin-top:16px;overflow:hidden;cursor:pointer;color:var(--tkt);font:inherit;transition:transform .18s ease}\
.tk-ent:active{transform:scale(.985)}\
.tk-ent.tix{min-height:250px;background:radial-gradient(circle at 78% 22%,rgba(216,188,128,.34),transparent 32%),linear-gradient(150deg,#3a2718 0%,#160f0d 55%,#0b0809 100%);min-height:220px}\
.tk-ent.mer{background:radial-gradient(circle at 80% 25%,rgba(150,110,220,.32),transparent 34%),linear-gradient(150deg,#2b1a44 0%,#150c22 60%,#0b0710 100%);min-height:200px}\
.tk-ent .lab{font-family:var(--font-label,serif);font-size:11px;letter-spacing:.3em;color:var(--tkg)}\
.tk-ent .ttl{font-size:27px;letter-spacing:.06em;margin:8px 0 6px;color:#fff}\
.tk-ent .st{font-size:14px;color:rgba(255,255,255,.72)}\
.tk-ent.tix .st,.tk-ent.tix .nx{max-width:calc(100% - 132px)}.tk-ent .nx{display:flex;gap:8px;align-items:center;margin-top:16px;font-size:12px;color:rgba(255,255,255,.62)}.tk-ent .nx b{display:block;color:#fff;font-size:15px;letter-spacing:.06em;margin-top:2px;font-weight:600}\
.tk-ent .nx i{width:18px;height:18px;border:1px solid rgba(216,188,128,.6);border-radius:4px;display:inline-block;position:relative;flex:0 0 18px}.tk-ent .nx i:after{content:'';position:absolute;left:3px;right:3px;top:5px;height:1px;background:rgba(216,188,128,.7)}\
.tk-gold{display:inline-flex;align-items:center;gap:8px;margin-top:16px;padding:12px 18px;border-radius:14px;background:linear-gradient(#f1ddb0,#d8bc80);color:#181209;font-size:14px;font-weight:700;border:0;font:inherit;cursor:pointer;min-height:44px}\
.tk-ent .more{position:absolute;right:20px;bottom:20px;font-size:12px;color:rgba(255,255,255,.55)}\
.tk-ent .circ{position:absolute;left:20px;bottom:20px;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.35);display:grid;place-items:center;color:#fff;font-size:18px}\
.tk-stub{position:absolute;right:16px;top:22px;width:118px;height:150px;border-radius:12px;background:linear-gradient(160deg,#1b1410,#0a0808);border:1px solid rgba(216,188,128,.35);box-shadow:0 18px 40px rgba(0,0,0,.55);transform:rotate(6deg);overflow:hidden}\
.tk-stub:before{content:'';position:absolute;right:-30px;top:44px;width:96px;height:96px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#3a2b2a,#0d0a0b 70%);box-shadow:inset -12px -8px 26px rgba(0,0,0,.7),0 0 26px rgba(216,188,128,.18)}\
.tk-stub:after{content:'THE SKY';position:absolute;left:12px;top:14px;font:600 11px/1 var(--font-label,serif);letter-spacing:.22em;color:#f4e4c1}\
.tk-stub s{position:absolute;left:12px;bottom:14px;text-decoration:none;font-size:6px;letter-spacing:.18em;color:rgba(244,228,193,.7);line-height:1.6;text-transform:uppercase}\
.tk-stub em{position:absolute;left:-6px;top:50%;width:12px;height:12px;border-radius:50%;background:#1c1029;margin-top:-6px}\
.tk-stack{position:absolute;right:14px;top:18px;width:150px;height:170px}\
.tk-stack img,.tk-stack span{position:absolute;width:92px;height:122px;border-radius:12px;object-fit:cover;border:1px solid rgba(216,188,128,.3);box-shadow:0 16px 34px rgba(0,0,0,.55);background:linear-gradient(160deg,#2a1a3a,#0c0812)}\
.tk-stack :nth-child(1){right:0;top:0;transform:rotate(9deg)}.tk-stack :nth-child(2){right:34px;top:14px;transform:rotate(-4deg)}.tk-stack :nth-child(3){right:64px;top:30px;transform:rotate(-14deg)}\
.tk-stack span{display:grid;place-items:center;font:600 10px/1 var(--font-label,serif);letter-spacing:.2em;color:#f4e4c1}\
.tk-ctx{margin:14px 4px 6px;font-size:12px;color:rgba(255,255,255,.5);text-align:center}\
.tk-div{display:flex;align-items:center;gap:12px;margin:26px 0 4px;font-family:var(--font-label,serif);font-size:11px;letter-spacing:.3em;color:rgba(216,188,128,.75)}.tk-div:before,.tk-div:after{content:'';flex:1;height:1px;background:rgba(216,188,128,.2)}\
#nav-wrap{transition:transform .22s ease,opacity .22s ease}body.tk-open #nav-wrap{transform:translateY(130%);opacity:0;pointer-events:none}\
:is(body.tk-open,body:has(.tk-sheet.show),html.tk-resume body,html.tk-paywait body) :is(.skyU:not(.skyB),#tkback,#b605-new,#__cmNew,#__updBar,#__restartTip,#__langBar){display:none!important}body:has(#tkback) :is(#b605-new,#__cmNew){display:none!important}\
.tk-layer{position:fixed;inset:0;z-index:99990;background:radial-gradient(circle at 50% -10%,var(--bg-top,#2a0e13),transparent 45%),var(--bg,#0b0709);overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 16px calc(40px + env(safe-area-inset-bottom));pointer-events:none}.tk-layer>*{opacity:0;transition:opacity .2s ease}\
.tk-layer.in{pointer-events:auto}.tk-layer.hold{visibility:hidden}.tk-layer.in>*{opacity:1}.tk-layer.out>*{opacity:0;transition-duration:.12s}\
@media (prefers-reduced-motion:reduce){.tk-layer>*,#nav-wrap,.tk-ent{transition:none}}\
.tk-bar{position:sticky;top:0;z-index:2;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 0 10px;margin:0 -16px 6px;padding-left:12px;padding-right:12px;background:linear-gradient(var(--bg,#0b0709) 70%,transparent)}\
.tk-bar button{background:none;border:0;color:#fff;font:inherit;font-size:15px;min-height:44px;min-width:44px;display:flex;align-items:center;gap:6px;cursor:pointer;padding:0 4px}\
.tk-bar .r{justify-content:flex-end}.tk-bar .c{font-family:var(--font-label,serif);font-size:12px;letter-spacing:.3em;color:var(--tkg);text-align:center}\
.tk-bar .chev{font-size:22px;line-height:1;color:var(--tkg)}\
.tk-hd{padding:6px 2px 14px}.tk-hd .tk-h1{font-size:34px}\
.tk-row{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;text-align:left;background:rgba(20,12,18,.7);border:1px solid rgba(216,188,128,.16);border-radius:18px;padding:16px 16px;margin-top:10px;color:var(--tkt);font:inherit;cursor:pointer;min-height:64px;transition:transform .16s}\
.tk-row:active{transform:scale(.985)}.tk-row.on{border-color:rgba(216,188,128,.55);background:rgba(28,18,22,.9)}\
.tk-row b{display:block;font-size:17px;letter-spacing:.06em;font-weight:600}.tk-row span{display:block;font-size:12px;color:rgba(255,255,255,.62);margin-top:5px;letter-spacing:.04em}\
.tk-pill{font-size:10px;font-weight:800;letter-spacing:.16em;padding:6px 10px;border-radius:999px;background:rgba(74,130,90,.25);color:#8fd4a0;border:1px solid rgba(143,212,160,.35);white-space:nowrap}\
.tk-pill.warn{background:rgba(160,120,40,.22);color:#efd9a9;border-color:rgba(239,217,169,.35)}.tk-pill.bad{background:rgba(140,60,60,.22);color:#e7a3a3;border-color:rgba(231,163,163,.35)}\
.tk-row .chv{color:var(--tkg);font-size:20px;flex:0 0 auto}\
.tk-past{margin-top:22px}.tk-past .tk-eyebrow{opacity:.7}.tk-past .tk-row{opacity:.6}\
.tk-pass{border-radius:22px;overflow:hidden;background:var(--tki);color:#111;box-shadow:0 26px 60px rgba(0,0,0,.55);margin-top:16px}\
.tk-pass.used,.tk-pass.dead{filter:saturate(.3);opacity:.8}\
.tk-art{height:118px;position:relative;background:radial-gradient(circle at 78% 20%,rgba(232,198,136,.55),transparent 22%),linear-gradient(140deg,#3a2a20,#0f0d0d 62%)}\
.tk-art b{position:absolute;left:20px;bottom:16px;font:400 34px/1 var(--font-display,'Playfair Display'),Georgia,serif;letter-spacing:.14em;color:#fff3df}\
.tk-art i{position:absolute;right:18px;top:16px;font-style:normal;font:500 10px/1 var(--font-label,serif);letter-spacing:.26em;color:#f4dfb8}\
.tk-body{padding:18px 20px 20px}\
.tk-title{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.tk-title b{font-size:22px;font-weight:600;letter-spacing:.04em;line-height:1.2;font-family:var(--font-display,serif),serif}\
.tk-st{font-size:11px;font-weight:800;letter-spacing:.16em;color:#3f7a4c;white-space:nowrap;padding-top:6px}.tk-st.bad{color:#8e4949}.tk-st.warn{color:#8a6a1f}\
.tk-info{display:grid;grid-template-columns:1.15fr 1fr;gap:14px 12px;padding-top:16px}\
.tk-lab{font-size:9px;color:#8a8275;letter-spacing:.18em;text-transform:uppercase;margin-bottom:5px}.tk-val{font-size:15px;line-height:1.3;font-weight:650;word-break:break-all}\
.tk-tear{height:0;border-top:1px dashed rgba(0,0,0,.22);margin:18px -20px 16px;position:relative}.tk-tear:before,.tk-tear:after{content:'';position:absolute;width:22px;height:22px;border-radius:50%;background:var(--bg,#0b0709);top:50%;transform:translateY(-50%)}.tk-tear:before{left:-31px}.tk-tear:after{right:-31px}\
.tk-qrwrap2{display:flex;flex-direction:column;align-items:center;padding:6px 0 2px}\
.tk-qrwrap2 canvas{width:min(240px,62vw)!important;height:min(240px,62vw)!important;display:block;max-width:none;background:#fff}\
.tk-qrid{font:11px ui-monospace,Menlo,monospace;color:#555;letter-spacing:.14em;margin-top:10px}\
.tk-reveal{width:100%;min-height:52px;border-radius:14px;border:1px dashed rgba(0,0,0,.3);background:#fff;color:#111;font:inherit;font-size:15px;font-weight:700;cursor:pointer;padding:14px}.tk-reveal small{display:block;font-size:11px;font-weight:500;color:#777;margin-top:4px}\
.tk-stubbox{background:#e6e0d3;border-radius:14px;padding:22px 12px;text-align:center;color:#4a4237}.tk-stubbox b{display:block;font-size:22px;letter-spacing:.1em}.tk-stubbox span{font-size:11px;letter-spacing:.06em}\
.tk-acts{display:grid;grid-template-columns:1fr 1.3fr;gap:10px;margin-top:14px}\
.tk-btn{width:100%;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:14px;background:#151015;color:var(--tkt);font:inherit;font-size:14px;font-weight:700;margin-top:10px;cursor:pointer;min-height:48px}\
.tk-btn.p{border-color:transparent;background:linear-gradient(#f1ddb0,#d8bc80);color:#181209}.tk-btn.g{background:transparent}.tk-btn:disabled{opacity:.4}\
.tk-acts .tk-btn{margin-top:0}\
.tk-card{background:rgba(20,12,18,.7);border:1px solid rgba(216,188,128,.16);border-radius:22px;padding:16px;margin-top:12px}\
.tk-card p{margin:0 0 8px;font-size:14px;line-height:1.6;color:rgba(255,255,255,.78)}\
.tk-in{width:100%;border:1px solid rgba(255,255,255,.14);background:#0b0709;color:var(--tkt);padding:14px;border-radius:14px;font:inherit;font-size:16px;margin-top:8px;-webkit-appearance:none}\
.tk-msg{font-size:12px;color:#e6a3a3;min-height:14px;margin-top:6px}.tk-msg.ok{color:#9bd1a6}\
.tk-chips{display:flex;gap:8px;margin:4px 0 14px;overflow-x:auto;scrollbar-width:none}.tk-chips::-webkit-scrollbar{display:none}\
.tk-chip{flex:0 0 auto;padding:9px 14px;border-radius:12px;border:1px solid rgba(216,188,128,.3);background:rgba(20,12,18,.6);color:rgba(255,255,255,.8);font:inherit;font-size:13px;cursor:pointer;min-height:38px}.tk-chip.on{background:linear-gradient(#f1ddb0,#d8bc80);color:#181209;border-color:transparent;font-weight:700}\
.tk-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}\
.tk-item{background:rgba(20,12,18,.7);border:1px solid rgba(216,188,128,.16);border-radius:20px;overflow:hidden;text-align:left;padding:0;color:var(--tkt);font:inherit;cursor:pointer;transition:transform .16s}.tk-item:active{transform:scale(.98)}\
.tk-item .im{aspect-ratio:1/1.05;background:linear-gradient(160deg,#241634,#0c0812);position:relative;display:grid;place-items:center;overflow:hidden}.tk-item .im img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}\
.tk-item .im .ph{font:600 12px/1 var(--font-label,serif);letter-spacing:.24em;color:#f4e4c1}\
.tk-tag{position:absolute;left:10px;bottom:10px;font-size:10px;letter-spacing:.08em;padding:5px 9px;border-radius:8px;background:rgba(10,6,10,.75);border:1px solid rgba(216,188,128,.35);color:#f4e4c1}\
.tk-item .nm{padding:12px 12px 4px;font-size:15px;font-weight:600}.tk-item .ds{padding:0 12px 14px;font-size:12px;color:rgba(255,255,255,.6)}\
.tk-empty{padding:34px 18px;text-align:center;color:rgba(255,255,255,.6);font-size:14px;line-height:1.6;border:1px dashed rgba(216,188,128,.25);border-radius:20px;margin-top:6px}\
.tk-hero{border-radius:24px;overflow:hidden;background:linear-gradient(160deg,#241634,#0c0812);aspect-ratio:1/1;display:grid;place-items:center;margin-top:8px;border:1px solid rgba(216,188,128,.2);position:relative}.tk-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.tk-hero .ph{font:600 16px/1 var(--font-label,serif);letter-spacing:.3em;color:#f4e4c1}\
.tk-dl{margin-top:16px}.tk-dl .k{font-size:10px;letter-spacing:.18em;color:var(--tkg);text-transform:uppercase;margin-top:14px}.tk-dl .v{font-size:16px;margin-top:4px;color:#fff}.tk-dl .v.big{font-size:26px;font-family:var(--font-display,serif),serif;letter-spacing:.04em}\
.tk-ben{margin:6px 0 0;padding:0;list-style:none}.tk-ben li{padding:10px 0;border-top:1px solid rgba(255,255,255,.08);font-size:14px;display:flex;gap:10px;align-items:center}.tk-ben li:before{content:'✦';color:var(--tkg);font-size:11px}\
.tk-sheet{position:fixed;inset:0;background:rgba(0,0,0,.74);z-index:100000;display:none;align-items:flex-end;justify-content:center}.tk-sheet.show{display:flex}\
.tk-box{width:min(100%,470px);max-height:92vh;overflow:auto;background:#130c12;border:1px solid rgba(216,188,128,.18);border-radius:28px 28px 0 0;padding:22px 18px calc(28px + env(safe-area-inset-bottom));color:var(--tkt);font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif}\
.tk-box h3{font-size:22px;margin:4px 0 6px;font-family:var(--font-display,serif),serif;font-weight:500;letter-spacing:.04em}.tk-box .tk-hint{font-size:13px;line-height:1.6;color:rgba(255,255,255,.62)}\
.tk-qrwrap{display:flex;justify-content:center;margin:18px 0 10px}.tk-qrbox{padding:14px;background:#f3f0e8;border-radius:22px;line-height:0}.tk-qrbox canvas{width:220px!important;height:220px!important;display:block;max-width:none}\
.tk-count{text-align:center;font-size:13px;color:#efd9a9;font-variant-numeric:tabular-nums;margin:6px 0}\
.tk-tiny{font-size:10px;color:var(--tkm);word-break:break-all;line-height:1.5;text-align:center}\
.tk-big{text-align:center;padding:26px 0 8px}.tk-big .ic{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;margin:0 auto 14px;font-size:30px;border:1px solid rgba(216,188,128,.42);color:#efd9a9}.tk-big .ic.ok{border-color:rgba(155,209,166,.4);color:#9bd1a6;background:rgba(155,209,166,.07)}\
.tk-menu{display:flex;flex-direction:column;gap:2px}.tk-menu button{text-align:left;background:none;border:0;border-top:1px solid rgba(255,255,255,.08);color:var(--tkt);font:inherit;font-size:16px;padding:16px 4px;min-height:52px;cursor:pointer}.tk-menu button.danger{color:#e7a3a3}.tk-menu button:first-child{border-top:0}\
.tk-toast{position:fixed;left:50%;bottom:calc(110px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#1b1418;border:1px solid rgba(216,188,128,.3);color:var(--tkt);padding:12px 20px;border-radius:999px;font-size:16px;z-index:100001;opacity:0;transition:.25s;pointer-events:none;white-space:nowrap}.tk-toast.in{opacity:1}\
.tk-cd{display:flex;gap:6px;margin-top:14px}.tk-cd div{background:rgba(0,0,0,.35);border:1px solid rgba(216,188,128,.28);border-radius:10px;padding:6px 8px;text-align:center;min-width:48px}.tk-cd b{display:block;font-size:18px;font-weight:600;font-variant-numeric:tabular-nums}.tk-cd span{font-size:9px;color:#b9ad97;letter-spacing:.1em}\
.tk-ent .st2{font-size:13px;color:rgba(255,255,255,.55);margin-top:4px}\
.tk-seg{display:flex;background:rgba(255,255,255,.06);border-radius:12px;padding:4px;margin:6px 0 4px}.tk-seg button{flex:1;border:0;background:none;color:rgba(255,255,255,.55);font:inherit;font-size:14px;padding:10px 0;border-radius:9px;cursor:pointer;min-height:40px}.tk-seg button.on{background:rgba(216,188,128,.18);color:#f4e4c1;font-weight:600}\
.tk-day{display:flex;align-items:baseline;gap:8px;margin:18px 0 8px 2px;font-size:14px}.tk-day b{font-size:16px}.tk-day span{color:#8f8676;font-size:13px}.tk-day i{width:8px;height:8px;border-radius:50%;background:#d8bc80;display:inline-block;margin-right:2px;transform:translateY(-1px)}.tk-day i.pu{background:#8b6fc0}\
.tk-ev{display:block;width:100%;text-align:left;border-radius:20px;overflow:hidden;border:1px solid rgba(216,188,128,.22);position:relative;color:var(--tkt);font:inherit;padding:0;cursor:pointer;transition:transform .16s}.tk-ev:active{transform:scale(.985)}\
.tk-ev.gold{background:radial-gradient(circle at 85% 20%,rgba(216,188,128,.28),transparent 40%),linear-gradient(150deg,#3a2718,#130d0c)}.tk-ev.pu{background:radial-gradient(circle at 85% 20%,rgba(150,110,220,.3),transparent 40%),linear-gradient(150deg,#2b1a44,#110a1a)}\
.tk-ev .top{display:flex;gap:14px;padding:16px;align-items:center}\
.tk-poster{width:78px;height:98px;border-radius:12px;flex:0 0 78px;border:1px solid rgba(216,188,128,.3);position:relative;overflow:hidden;background:radial-gradient(circle at 60% 30%,#6b4a2c,#140e0c 70%)}.tk-ev.pu .tk-poster{background:radial-gradient(circle at 60% 30%,#4b3272,#0e0916 70%)}\
.tk-poster b{position:absolute;left:8px;bottom:8px;font:600 9px/1 var(--font-label,serif);letter-spacing:.2em;color:#f4e4c1}\
.tk-ev .n{font:500 19px/1.3 var(--font-display,serif),serif;letter-spacing:.04em}.tk-ev .m{font-size:12px;color:rgba(255,255,255,.66);margin-top:6px;line-height:1.5}\
.tk-ev .foot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;background:rgba(0,0,0,.35);border-top:1px solid rgba(216,188,128,.14);font-size:13px;min-height:52px}\
.tk-ev .foot .l{color:#e9dfcf}.tk-ev .foot .l.dim{color:rgba(255,255,255,.66)}\
.tk-chip{padding:8px 12px;border-radius:999px;font-size:12px;font-weight:700;border:0;font-family:inherit;white-space:nowrap;cursor:pointer;min-height:34px}.tk-chip.g{background:rgba(74,130,90,.25);color:#8fd4a0;border:1px solid rgba(143,212,160,.35)}.tk-chip.o{background:linear-gradient(#f1ddb0,#d8bc80);color:#181209}.tk-chip.d{background:rgba(216,188,128,.16);color:#f4e4c1;border:1px solid rgba(216,188,128,.4)}.tk-chip.x{background:rgba(255,255,255,.08);color:rgba(255,255,255,.5)}\
.tk-hint2{font-size:12px;color:rgba(255,255,255,.4);text-align:center;margin-top:18px;line-height:1.6}\
.tk-lock{text-align:center;padding:4px 0 2px}.tk-lock .ic{width:54px;height:54px;border-radius:50%;margin:0 auto 10px;border:1.5px solid #c9b37f;display:grid;place-items:center;font-size:22px;color:#8a6a1f}.tk-lock b{font-size:15px}.tk-lock p{font-size:12px;color:#6d6558;margin-top:6px;line-height:1.6}\
.tk-lcd{display:flex;justify-content:center;gap:8px;margin-top:12px}.tk-lcd div{background:#e7e1d4;border-radius:10px;padding:7px 10px;min-width:56px;text-align:center}.tk-lcd b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.tk-lcd span{font-size:10px;color:#7a7266}\
.tk-list{margin-top:14px;border-radius:18px;background:rgba(20,12,18,.8);border:1px solid rgba(216,188,128,.14);overflow:hidden}\
.tk-list button{display:flex;width:100%;justify-content:space-between;align-items:center;padding:14px 16px;font:inherit;font-size:15px;color:var(--tkt);background:none;border:0;border-top:1px solid rgba(255,255,255,.07);cursor:pointer;min-height:50px;text-align:left}.tk-list button:first-child{border-top:0}.tk-list button span{color:var(--tkg);font-size:16px}.tk-list button.dim{color:rgba(255,255,255,.7)}\
.tk-banner{margin-top:12px;padding:10px 14px;border-radius:14px;background:rgba(216,188,128,.12);border:1px solid rgba(216,188,128,.35);color:#f4e4c1;font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:10px}\
.tk-prog{margin:12px 0 4px}.tk-prog .tt{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;color:rgba(255,255,255,.7)}.tk-prog .tt b{font:500 22px var(--font-display,serif),serif;color:#f0dcaa}\
.tk-pbar{height:6px;border-radius:9px;background:rgba(255,255,255,.08);margin-top:8px;overflow:hidden}.tk-pbar i{display:block;height:100%;background:linear-gradient(90deg,#b58df0,#d8bc80)}\
.tk-item.lk .im:after{content:'🔒';position:absolute;inset:0;display:grid;place-items:center;font-size:24px;background:rgba(8,5,10,.42)}.tk-item.lk .im img{filter:saturate(.55)}.tk-item.lk .nm{color:rgba(255,255,255,.7)}\
.tk-item .ibtn{display:block;margin:0 12px 12px;padding:9px 0;border-radius:10px;border:1px solid rgba(216,188,128,.4);text-align:center;font-size:12px;color:#f4e4c1;background:none;font-family:inherit;width:calc(100% - 24px);cursor:pointer;min-height:36px}.tk-item .ibtn.done{background:rgba(216,188,128,.16)}.tk-item .ibtn.buy{background:linear-gradient(#f1ddb0,#d8bc80);color:#181209;border-color:transparent;font-weight:700}\
.tk-pastrow{display:flex;gap:12px;align-items:center;width:100%;text-align:left;background:rgba(20,12,18,.6);border:1px solid rgba(255,255,255,.07);border-radius:16px;padding:12px 14px;margin-top:10px;color:var(--tkt);font:inherit;cursor:pointer;min-height:60px}.tk-pastrow .pp{width:34px;height:44px;border-radius:8px;background:linear-gradient(160deg,#3a2a20,#0f0d0d);flex:0 0 34px;border:1px solid rgba(216,188,128,.25)}.tk-pastrow b{display:block;font-size:15px}.tk-pastrow span{display:block;font-size:12px;color:rgba(255,255,255,.55);margin-top:3px}.tk-pastrow .chv{margin-left:auto;color:var(--tkg)}\
.tk-tierlist{margin:6px 0 12px;display:flex;flex-direction:column;gap:10px}\
.tk-tier{display:block;width:100%;text-align:left;background:rgba(255,255,255,.05);border:1px solid rgba(216,188,128,.28);border-radius:14px;padding:13px 15px;color:var(--tkt);font:inherit;cursor:pointer;min-height:64px}\
.tk-tier .tt{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.tk-tier .tt b{font-size:16px;color:#f4e4c1}.tk-tier .pr{font:600 17px var(--font-display,serif),serif;color:#f0dcaa}\
.tk-tier .mt{font-size:12px;color:rgba(255,255,255,.6);margin-top:4px}.tk-tier .mt .so{color:#e7a3a3}\
.tk-tier .pk{font-size:12px;color:rgba(255,255,255,.5);margin-top:6px;line-height:1.5}\
.tk-tier.off{opacity:.45;border-style:dashed;cursor:default}\
.tk-perks,.tk-perkbox{background:rgba(216,188,128,.07);border:1px solid rgba(216,188,128,.2);border-radius:12px;padding:11px 14px;margin:0 0 12px}\
.tk-perkbox{margin:12px 16px 0}\
.tk-perks .pt,.tk-perkbox .pt{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#c9a86a;margin-bottom:6px}\
.tk-perks ul,.tk-perkbox ul{margin:0;padding-left:16px}.tk-perks li,.tk-perkbox li{font-size:13px;line-height:1.7;color:rgba(255,255,255,.82)}\
.tk-seatnote{font-size:12px;line-height:1.6;color:rgba(255,255,255,.62);margin:0 0 12px}.tk-seatnote b{color:#f0dcaa}\
.tk-tierbadge{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:2px 0 10px}.tk-tierbadge .bd{font-size:12px;font-weight:700;color:#181209;background:linear-gradient(#f1ddb0,#d8bc80);border-radius:20px;padding:4px 11px}.tk-tierbadge .sn{font-size:12px;color:#c9a86a;letter-spacing:.05em}\
.tk-steps{display:flex;align-items:center;justify-content:center;gap:8px;margin:2px 0 14px;font-size:12px;color:rgba(255,255,255,.4)}.tk-steps .on{color:#f0dcaa;font-weight:600}.tk-steps i{color:rgba(255,255,255,.25)}\
.tk-order{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:12px 14px;margin:4px 0 12px}.tk-order .r{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:5px 0;font-size:14px;color:rgba(255,255,255,.82)}.tk-order .r b{color:#f4e4c1}.tk-order .r.tot{border-top:1px solid rgba(255,255,255,.1);margin-top:4px;padding-top:9px;font-size:15px}.tk-order .r.tot b{font:600 19px var(--font-display,serif),serif;color:#f0dcaa}\
.tk-to{font-size:13px;color:rgba(255,255,255,.8);margin:2px 0 10px}.tk-to b{color:#f4e4c1}.tk-to.dim{color:rgba(255,255,255,.6)}\
.tk-terms{font-size:11px;line-height:1.6;color:rgba(255,255,255,.42);margin:2px 0 12px}\
.tk-a2hs{font-size:12px;line-height:1.6;color:rgba(255,255,255,.62);background:rgba(216,188,128,.08);border:1px solid rgba(216,188,128,.22);border-radius:12px;padding:10px 12px;margin:2px 0 12px}.tk-a2hs b{color:#f4e4c1}\
.tk-spin{width:34px;height:34px;margin:0 auto 12px;border:3px solid rgba(216,188,128,.25);border-top-color:#e8c987;border-radius:50%;animation:tksp .8s linear infinite}@keyframes tksp{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.tk-spin{animation-duration:2s}}\
.tk-codebox{margin:10px auto 0;text-align:center}.tk-codebox span{display:block;font-size:11px;letter-spacing:.2em;color:var(--tkm);text-transform:uppercase}.tk-codebox b{display:block;font:700 30px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;color:#f4e4c1;margin-top:4px}\
.tk-tabs{display:flex;background:rgba(255,255,255,.07);border-radius:12px;padding:3px;margin:14px 0 12px}.tk-tabs button{flex:1;min-height:40px;border:0;border-radius:10px;background:none;color:rgba(255,255,255,.6);font:inherit;font-size:14px;cursor:pointer}.tk-tabs button.on{background:rgba(216,188,128,.22);color:#f4e4c1;font-weight:600}\
.tk-cam{position:relative;width:100%;aspect-ratio:1/1;max-height:60vh;background:#000;border-radius:16px;overflow:hidden}.tk-cam video{width:100%;height:100%;object-fit:cover;display:block}.tk-cam .fr{position:absolute;inset:14%;border:2px solid rgba(255,255,255,.75);border-radius:14px;box-shadow:0 0 0 999px rgba(0,0,0,.35);pointer-events:none}.tk-camtxt{position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:13px;text-shadow:0 1px 3px #000;min-height:18px}\
.tk-codein{font:700 26px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace!important;letter-spacing:.18em;text-align:center;text-transform:uppercase}\
.tk-addbtn{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:0 0 12px;padding:10px 14px;border-radius:14px;border:1px dashed rgba(216,188,128,.5);background:rgba(216,188,128,.06);color:#f4e4c1;font:inherit;font-size:15px;font-weight:600;text-align:left;cursor:pointer}.tk-addbtn span{font-weight:400;font-size:12px;color:rgba(255,255,255,.5);margin-left:auto;text-align:right}\
.tk-ev .foot.pp{border-top:1px dashed rgba(255,255,255,.1)}.tk-ev .foot.pp .l small{display:block;font-size:11px;color:rgba(255,255,255,.45);font-weight:400}\
.tk-photos{margin:12px 16px 0;padding:14px 16px;border-radius:14px;background:rgba(20,12,18,.6);border:1px solid rgba(255,255,255,.07)}.tk-photos b{display:block;font-size:14px;color:var(--tkt)}.tk-photos span{display:block;font-size:12px;color:rgba(255,255,255,.55);margin-top:4px;line-height:1.6}\
@media (max-width:360px){.tk-h1{font-size:28px}.tk-ent .ttl{font-size:22px}.tk-stub{width:92px;height:118px;right:12px}.tk-ent.tix .st,.tk-ent.tix .nx{max-width:calc(100% - 100px)}.tk-ent .nx b{font-size:13px}.tk-stack{width:120px}.tk-stack img,.tk-stack span{width:72px;height:96px}.tk-grid{grid-template-columns:1fr}}\
";

  /* ---------- API（text/plain 免 preflight） ---------- */
  function api(path, body, method) {
    if (C.demo) return DEMO.call(path, body || {});
    var opt = { method: method || (body ? "POST" : "GET") };
    if (body) { opt.headers = { "Content-Type": "text/plain;charset=UTF-8" }; opt.body = JSON.stringify(body); }
    return fetch(C.api + path, opt).then(function (r) { return r.json(); });
  }
  /* B518T（付款檢查 11/12，T4）：從綠界回來問「這筆付了沒」專用。後台很慢時不乾等：ms 內沒回就當作查不到（丟錯），
     交給原本「查不到」的路（買票問「剛剛的付款完成了嗎？」、周邊出「付款狀態確認中」，都有按鈕可以按）。建立付款等一般呼叫不走這裡，不受影響 */
  var RET_MS = 7000;
  function apiT(path, body, ms) {
    if (C.demo) return api(path, body);
    if (path === "/ticket/order" && n14TestApi())
      return n14Request(path, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(body) }, ms || RET_MS).then(JSON.parse);
    var ac = window.AbortController ? new AbortController() : null, opt = { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body) };
    if (ac) opt.signal = ac.signal;
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { try { if (ac) ac.abort(); } catch (e) {} rej(new Error("timeout")); }, ms || RET_MS);
      fetch(C.api + path, opt).then(function (r) { return r.json(); }).then(function (j) { clearTimeout(t); res(j); }, function (e) { clearTimeout(t); rej(e); });
    });
  }

  /* ---------- 假資料（?tkdemo=1） ---------- */
  var DEMO = (function () {
    var now = Date.now();
    var P14 = { vvip: ["看最後 10 分鐘試音", "15:50 起一對一，每人 60 秒（互動約 50 秒，換人約 10 秒）：拍照、簽名、聊天、握手", "特卡基本款＋海報", "散場和成晞擊掌", "全場大合照"], vip: ["特卡 2 張", "散場和成晞擊掌", "全場大合照"], ga: ["進場看演出", "全場大合照"] };
    var so = /[?&]tksold=1/.test(location.search), t14 = function (key, name, price, cap, sold) { if (so) sold = cap; return { key: key, name: name, price: price, cap: cap, sold: sold, left: cap - sold, numFrom: 1, numTo: cap, perks: P14[key], productKey: "meet-20270214-" + key, onSale: sold < cap }; };
    var ev = [{ id: "meet-20270214", code: "0214", name: "CHANCE 出道十年 首場演唱會", startAt: "2027-02-14T17:45:00+08:00", venue: "NUZONE（統創企業大樓 2F）", capacity: 300, sold: 21, left: 279, tiers: [t14("vvip", "1V1 席", 4880, 40, 6), t14("vip", "前區", 2880, 110, 9), t14("ga", "後區", 1480, 150, 6)], productKey: "meet-20270214", onSale: !so, photoPrice: 0, photoOnSale: false, ppKey: "pp-meet-20270214" }];
    var T = [{ id: "0214-DEMO2345", eventId: "meet-20270214", status: "valid", ver: 1, issuedAt: new Date(now - 86400e3).toISOString(), usedAt: null, owner: "you@demo", transferPending: false, tier: dT().tier, tierName: dT().name, seatNo: 7, seat: "007", perks: dT().perks, event: ev[0], qr: "CT1.0214-DEMO2345.1.0123456789abcdef0123", canTransfer: true, expired: false },
             { id: "0901-DEMO6789", eventId: "meet-past", status: "used", ver: 2, issuedAt: new Date(now - 30 * 86400e3).toISOString(), usedAt: "2026-09-01T13:12:00+08:00", owner: "you@demo", transferPending: false, event: { id: "meet-past", code: "0901", name: "THE SKY 上線派對", startAt: "2026-09-01T13:00:00+08:00", venue: "微風 MEGA STUDIO" }, qr: null, canTransfer: false, expired: true }];
    var pending = null, sessions = {}, PP = {};
    return { call: function (p, b) { return new Promise(function (res) { setTimeout(function () { res(route(p, b)); }, 350); }); },
      buyPP: function (email, evId) { (PP[email] = PP[email] || []).push(evId); },
      buyTicket: function (email, evId, tier) { var e = ev.filter(function (x) { return x.id === evId; })[0]; var T2 = (e && e.tiers) ? e.tiers.filter(function (x) { return x.key === tier; })[0] : null; var seatNo = T2 ? (T2.numFrom + T2.sold) : null; var t = { id: (e && e.code || "TK") + "-" + Math.random().toString(36).slice(2, 10).toUpperCase(), eventId: evId, status: "valid", ver: 1, issuedAt: new Date().toISOString(), usedAt: null, owner: email, transferPending: false, tier: tier || null, tierName: T2 ? T2.name : null, seatNo: seatNo, seat: seatNo ? ("00" + seatNo).slice(-3) : null, perks: T2 ? T2.perks : [], event: e, canTransfer: true, expired: false }; t.qr = "CT1." + t.id + ".1.0123456789abcdef0123"; T.push(t); if (T2) { T2.sold++; T2.left = Math.max(0, (T2.left || T2.cap) - 1); } if (e) { e.sold++; } return t; } };
    function route(p, b) {
      if (p.indexOf("/ticket/merch") === 0) return demoMerch(p, b);
      if (p === "/ticket/events") return { ok: true, events: demoPPT(ev) };
      if (p === "/interest") return { ok: true };
      if (p === "/ticket/otp") return { ok: true, sent: true };
      if (p === "/ticket/login") { if (b.otp && b.otp !== "123456") return { ok: false, error: "otp_wrong" }; var s = "demo-" + b.email; sessions[s] = b.email; if (b.code) T.forEach(function (t) { if (t.owner === "you@demo") t.owner = b.email; }); return { ok: true, session: s, email: b.email }; }
      var me = sessions[b.session] || "you@demo";
      if (p === "/ticket/mine") return { ok: true, email: me, photopass: PP[me] || [], tickets: T.filter(function (t) { return t.owner === me; }).map(function (t) { return Object.assign({}, t, { transferPending: !!(pending && pending.ticketId === t.id) }); }) };
      if (p === "/ticket/transfer/start") { pending = { token: "DEMOTOKEN", code: "DM7K2X", ticketId: b.ticketId, from: me, exp: Date.now() + 600e3 }; return { ok: true, token: pending.token, code: pending.code, exp: pending.exp, url: location.origin + location.pathname + "?tkdemo=1&transfer=DEMOTOKEN", ttl: 600 }; }
      if (p === "/ticket/transfer/cancel") { pending = null; return { ok: true }; }
      if (p.indexOf("/ticket/transfer/peek") === 0) { if (!pending) pending = { token: "DEMOTOKEN", code: "DM7K2X", ticketId: "0214-DEMO2345", from: "you@demo", exp: Date.now() + 600e3 }; if (/code=/.test(p) && !/code=DM7K2X/i.test(p)) return { ok: false, error: "code_wrong" }; return { ok: true, token: pending.token, from: "yo***@demo", exp: pending.exp, ticketId: pending.ticketId, event: ev[0] }; }
      if (p === "/ticket/transfer/accept") { if (!pending) return { ok: false, error: "transfer_expired" }; if (b.code && String(b.code).toUpperCase() !== pending.code) return { ok: false, error: "code_wrong", message: "代碼不對或已過期" }; var t = T.filter(function (x) { return x.id === pending.ticketId; })[0]; if (t.owner === me) return { ok: false, error: "self" }; t.owner = me; t.ver++; pending = null; return { ok: true, ticket: t }; }
      return { ok: false, error: "not_found" };
    }
  })();

  /* ---------- 身分 ---------- */
  function unlockCreds() {
    if (lsGet("tk:loggedout")) return null;   // 按過登出就不用專輯資料自動登回去（CÉON 11/07）；音樂解鎖不受影響
    if (TKAPI === "test") return null;   // B359T：專輯解鎖的帳號不在隔離測試後台；不拿它自動登入或當收票信箱（否則票和周邊會寄到沒有 +數字 的信箱）
    for (var i = 0; i < C.unlockKeys.length; i++) {
      try { var o = JSON.parse(lsGet(C.unlockKeys[i]) || "null"); if (o && o.email && o.code) return { email: String(o.email).trim().toLowerCase(), code: String(o.code).trim() }; } catch (e) {}
    }
    return null;
  }
  /* A second tab can finish a sign-in. Resume a matching concert checkout only
     after the session and address have both been confirmed by the ticket service. */
  var n14Joining = null;
  function n14JoinCheckout() {
    if (C.demo || S.session || document.hidden || !o14On() || S.layers[S.layers.length - 1] !== "checkout") return;
    var b = S.buy, user = n14Identity(lsGet(K.email)), stored = lsGet(K.sess), version = n14Reads.account;
    var mail = document.querySelector(".tk-sheet.show .o14-box #tk-em2");
    function same() {
      var field = document.querySelector(".tk-sheet.show .o14-box #tk-em2");
      return !S.session && S.buy === b && version === n14Reads.account && o14Top() &&
        mail === field && (!field || field.__n14Checkout && n14Identity(field.value) === user) &&
        stored === lsGet(K.sess) && n14Identity(lsGet(K.email)) === user;
    }
    if (!stored || !user || !same() || n14Joining === stored) return;
    n14Joining = stored;
    function finish() { if (n14Joining === stored) n14Joining = null; }
    n14Read("/ticket/mine", { session: stored }).then(function (j) {
      if (!same() || !j || j.ok !== true || j.error || n14Identity(j.email) !== user || !n14List(j.tickets)) return;
      setSession(stored, user);
      if (mail) closeSheet();
      n14ResumeCheckout();
      loadMine(true, true).then(function () { if (S.buy === b && o14Top()) o14Sync(true); });
    }).then(finish, finish);
  }
  /* A different tab may sign out, or sign in with another account, while the
     ticket, the SDK or an order check is still on screen. Invalidate this
     page, without touching the other tab's credentials or cancelling orders. */
  function n14CurrentSession() {
    return C.demo || !!S.session && S.session === lsGet(K.sess);
  }
  function n14UseSavedDetails() {
    if (C.demo || !o14On()) return true;
    var profile = whoGet(), account = String(S.email || "").trim().toLowerCase();
    return !n14Reads.noAutofill && n14CurrentSession() &&
      (!profile.em || String(profile.em).trim().toLowerCase() === account) &&
      (!profile.q || !profile.q.em || String(profile.q.em).trim().toLowerCase() === account);
  }
  function n14ClosePrivate(expired) {
    n14Reads.noAutofill = true;
    var sheet = document.querySelector("#ecpg-sheet.ecpg-14"), layers = S.layers || [];
    var active = sheet || o14On() && layers.indexOf("checkout") >= 0 ||
      layers.some(function (name) { return /^(pass|wallet|bought|done|v2qr|mcode)$/.test(name); });
    var paid = !!lsGet("tk:unseen");
    S.confirming = S.paying = null;
    S.payAtt = (S.payAtt || 0) + 1;
    S.payBusy = 0; S.payGone = false;
    S.ost = S.done = S.coDraft = S.transfer = null;
    S.tickets = []; S.out = []; S.photopass = []; S.morders = [];
    S.stale = false; S.expired = !!expired; WHO.sv = null;
    if (!active) return;
    if (sheet) {
      sheet.__closed = true; if (sheet.__finish) sheet.__finish();
      sheet.remove();
      var mask = document.querySelector(".ecpg-mask"); if (mask) mask.remove();
    }
    if (qrIsOpen()) qrClose(true);
    clearTimeout(unT); unT = 0; n14ReceiptReview = null; n14Sending = null;
    if (n14Earlier && n14Earlier.timer) clearTimeout(n14Earlier.timer);
    n14Earlier = null;
    payCover(false); p14Off(); p14QuitOff(); r14Shut();
    closeSheet(); sumStop(); ecpgBannerOff();
    while (S.layers.length && /^(pass|wallet|bought|done|v2qr|mcode)$/.test(S.layers[S.layers.length - 1])) popLayer(true);
    if (!expired && o14On() && S.layers[S.layers.length - 1] === "checkout") {
      popLayer(true); S.coDraft = null; S.buy = null; S.o14 = null;
    }
    if (o14On()) {
      S.buy.email = ""; S.buy.otpSent = false;
      S.buy.tOk = S.buy.tSeen = false; S.buy.n14OptOut = true;
      if (layerEl("checkout")) renderLayer("checkout");
    }
    render();
    toast(expired ? o14L("登入已過期，請重新登入。", "Your session expired. Please sign in again.") :
      paid ? o14L("帳號已變更。請用原帳號查看付款結果，請勿重複付款。", "Account changed. Check your payment in the original account before paying again.") :
      o14L("登入狀態已變更，請重新確認帳號。", "Sign-in changed. Please check your account."));
  }
  function n14SyncSession() {
    if (!S.session) return n14JoinCheckout();
    if (C.demo || n14CurrentSession()) return;
    n14ResetBuyer();
    S.session = null; S.email = "";
    n14ClosePrivate(false);
  }
  window.addEventListener("storage", function (e) {
    if (e.key === K.sess || e.key === K.email || e.key === null) n14SyncSession();
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) n14SyncSession();
  }, true);
  window.addEventListener("pageshow", n14SyncSession, true);
  function ensureSession() {
    if (!(C.demo && S.session)) {
      var session = lsGet(K.sess), email = lsGet(K.email) || "";
      if (S.session && (S.session !== session || S.email && email && S.email !== email)) {
        n14ResetBuyer(); n14Reads.noAutofill = true;
        S.tickets = []; S.out = []; S.photopass = []; S.morders = [];
      }
      S.session = session; S.email = email;
    }
    if (S.session) { whoSoon(); return Promise.resolve(true); }
    var u = unlockCreds();
    if (!u) return Promise.resolve(false);
    var account = n14Reads.account;
    return n14Read("/ticket/login", { email: u.email, code: u.code }).then(function (j) {
      if (account !== n14Reads.account || !j || !j.ok || !j.session) return false;
      setSession(j.session, j.email); return true;
    }).catch(function () { return false; });
  }
  function setSession(s, email) {
    if (S.email && String(S.email).toLowerCase() !== String(email).toLowerCase()) n14Reads.noAutofill = true;
    if (s !== S.session || email !== S.email) n14ResetBuyer();
    if (email !== S.email) { S.tickets = []; S.out = []; S.photopass = []; S.morders = []; }   /* B563T：換一個帳號登入 → 上一個帳號的票不留在畫面上 */
    mineDrop(); S.expired = false; S.stale = false; lsSet("tk:expired", null);   /* B563T：重新登入後，手機裡存的票重新抓；「登入已過期」的提醒收掉 */
    S.session = s; S.email = email; lsSet(K.sess, s); lsSet(K.email, email); lsSet("tk:loggedout", null); whoSoon();
  }
  function clearSession() {
    n14HideGift(); n14ResetBuyer();
    S.out = []; S.photopass = []; S.morders = []; S.transfer = null; S.expired = false; S.stale = false; mineDrop(); lsSet("tk:expired", null); lsSet("tk:tr", null);   /* B563T：登出、登入過期 → 手機裡存的票和轉讓連結一起清掉 */
    S.coDraft = null; S.session = null; S.tickets = []; lsSet(K.sess, null); lsSet("tk:phone", null); lsSet("tk:me", null); lsSet("tk:nick", null); WHO.sv = null; if (S.buy) S.buy.nick = S.buy.phone = "";   // B347T：登出也清掉記住的手機；B387T：也清掉記住的姓名、地址
  }
  /* B387T（CÉON 11/02）：在任何一頁填過的姓名、手機、地址，其他頁直接帶入，不用再打。只存在這支手機（localStorage），登出就清掉。
     只補空的欄位，不蓋掉這一頁已經填的。 */
  function meGet() { try { return JSON.parse(lsGet("tk:me") || "null") || {}; } catch (e) { return {}; } }
  function meSet(patch) {
    var m = meGet(), ch = false;
    Object.keys(patch).forEach(function (k) { var v = String(patch[k] == null ? "" : patch[k]).trim().slice(0, 160); if (v && m[k] !== v) { m[k] = v; ch = true; } });
    if (ch) { m.at = Date.now(); lsSet("tk:me", JSON.stringify(m)); }
  }
  document.addEventListener("input", function (e) { var t = e.target; if (o14On()) return n14RememberInput(t); if (t && t.id === "tk-bph") meSet({ phone: t.value }); }, true);
  document.addEventListener("input", function (e) { var t = e.target; if (t && (t.id === "tk-trn" || t.id === "tk-trp")) { t.classList.remove("err"); msg("#tk-trmsg", ""); } }, true);   // B567T：收票填姓名手機，開始打字就拿掉紅框和提示   // 買票的手機打了就記住
  function meFill(obj, map) { var m = meGet(), n = 0; Object.keys(map).forEach(function (k) { var v = m[map[k]]; if (v) { if (obj[k] !== v) obj[k] = v; n++; } }); return n; }   // map：{ 這頁的欄位: 記住的欄位 }；每一頁打字都會存進來，所以記住的一定是最新的
  function testReset() {   // B359T（只在測試版）：登出票務、清掉付款中的紀錄、換下一個「信箱名＋數字」；票留在測試後台，不刪
    if (TKAPI !== "test") return;
    if (n14AlertOnReset()) return;
    var cur = lsGet(K.email) || "", m = /^([^+@\s]+)\+(\d+)@([^@\s]+)$/.exec(cur), next = m ? m[1] + "+" + ((+m[2] || 0) + 1) + "@" + m[3] : "";   // B402T：只有原本就用「＋數字」的人才自動換下一個；一般 Email 重設後留空
    clearSession(); S.email = ""; S.morders = []; S.photopass = []; S.done = null; S.ost = null; S.buy = null; S.mx = null; S.claim = null; S.walletMerch = false;
    ["tk:lastorder", "tk:paying", "tk:pending", "tk225:m", "tk:unseen", "tk:otp"].forEach(function (k) { lsSet(k, null); });
    try { sessionStorage.removeItem("tk225:m"); sessionStorage.removeItem("tk225:bf"); } catch (e) {}
    lsSet(K.email, next || null);
    closeAll(); render(); toast(next ? "已重設。下一個測試信箱：" + next : "已重設。");
  }

  /* ---------- 資料 ---------- */
  function noTestTag(e) { if (e && e.name) e.name = String(e.name).replace("（測試場）", ""); return e; }   /* B452T：測試資料的場次名稱不顯示「（測試場）」 */
  var ltPriceAsked = false;
  function ltPriceSync() {   // B503T（CÉON 11/11）：SHOP 上寫信的價格跟後台一樣（後台改價，這裡也跟著變）
    if (ltPriceAsked || LETTERS_CFG.demo || !lettersVisible()) return; ltPriceAsked = true;
    fetch(C.api + "/letters/overview", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: "{}" }).then(function (r) { return r.json(); }).then(function (j) {
      var p = j && j.period && Number(j.period.price), u = j && j.period && Number(j.period.perUser); if (!(p > 0)) return;
      var line = "NT$" + p + " · 每人每月" + (u > 1 ? " " + u + " 封" : "一封");   /* B514T：每人每月幾封也跟後台一樣 */
      var cap = j && j.period && Number(j.period.capacity), desc = cap > 0 ? "每月只收" + (cap === 20 ? "二十" : " " + cap + " ") + "封，月底前他會親自讀完。" : SHOP_HOME_LETTERS.desc;   /* B563T（CÉON 11/14）：每月收幾封也跟後台一樣；後台沒給就照舊寫二十 */
      if (line === SHOP_HOME_LETTERS.line && desc === SHOP_HOME_LETTERS.desc) return;
      LETTERS_CFG.price = p; SHOP_HOME_LETTERS.line = line; SHOP_HOME_LETTERS.desc = desc; if (cap > 0) LETTERS_CFG.quota = cap;
      try { render(); } catch (e) {}
    }).catch(function () {});
  }
  var evAgainT = 0;
  /* A buyer can open the shop, switch apps and return while an earlier request
     is still in flight. Apply the newest completed request for each resource.
     Only a confirmed response may authorize a purchase. Cached passes stay readable. */
  var n14Reads = { serial: 0, events: 0, mine: 0, merch: 0, account: 0, failed: 0 };
  function n14Read(path, body) {
    if (C.demo) return api(path, body);
    var opts = { method: body ? "POST" : "GET", cache: "no-store" };
    if (body) {
      opts.headers = { "Content-Type": "text/plain;charset=UTF-8" };
      opts.body = JSON.stringify(body);
    }
    /* 驗證碼不對、寄太快、登入過期、系統忙：後台的回覆碼不是 2xx，原因寫在內容裡，要讀出來，不能說成斷線 */
    return n14Request(path, opts, 8000, /^(401|429|503)$/).then(JSON.parse);
  }
  function n14Account(owner, version) {
    return !!owner && owner === S.session && version === n14Reads.account;
  }
  function n14ResetBuyer() {
    n14Reads.review = null;
    n14Reads.account++; n14Reads.merchFailed = false;
    var previousNotice = document.getElementById("tkback");
    if (previousNotice && previousNotice.__api) previousNotice.__api.hide();
    S.lastFetch = 0;
    S.heldOk = S.p14Ok = S.o14 = null;
    if (o14On()) {
      S.buy.tSeen = S.buy.tOk = false; S.buy.n14ReadOnce = null;
      S.buy.n14OptOut = true;
      S.buy.nick = S.buy.phone = "";
      S.buy.n14Edited = {};
      n14Reads.closing = true;
      var l = layerEl("checkout");
      if (l) {
        if (l.contains(document.activeElement)) document.activeElement.blur();
        ["#tk-bnick", "#tk-bph"].forEach(function (id) { var f = l.querySelector(id); if (f) f.value = ""; });
      }
      n14Reads.closing = false;
    }
  }
  function n14List(xs) {
    return Array.isArray(xs) && xs.every(function (x) { return !!x && typeof x === "object" && !Array.isArray(x); });
  }
  function n14EventOK(ev) {
    if (!is14(ev) || startMs(ev) == null || !n14List(ev.tiers) || !ev.tiers.length) return false;
    var seen = Object.create(null);
    return ev.tiers.every(function (t) {
      if (["vvip", "vip", "ga"].indexOf(t.key) < 0 || seen[t.key]) return false;
      seen[t.key] = true;
      return typeof t.onSale === "boolean" && typeof t.productKey === "string" && !!t.productKey;
    });
  }
  function n14EvState() {
    return S.evFail ? "failed" : S.evHidden ? "hidden" : S.evSeen ? "" : "loading";
  }
  function n14EvSig() { return n14EvState() + JSON.stringify(S.events); }
  function n14BuyBlock() {
    if (C.demo) return "";
    var issue = n14EvState();
    if (issue === "failed") return o14L("暫時無法更新票況", "Availability could not be updated.");
    if (issue === "hidden") return o14L("這場演唱會目前未開放購票", "Ticket sales are unavailable for this show.");
    if (issue) return o14L("正在確認最新票況…", "Checking availability…");
    if (S.session && S.stale) return o14L("無法確認已購張數，請重新整理", "Could not check your tickets. Please refresh.");
    if (S.session && !S.lastFetch) return o14L("正在確認已購張數…", "Checking your tickets…");
    return "";
  }
  function n14LoadAgain() {
    clearTimeout(evAgainT);
    var next = Math.min(30, 4 * Math.pow(2, Math.min(n14Reads.failed++, 3)));
    evAgainT = setTimeout(function () { if (S.evFail && evShown()) evReload(); }, next * 1000);
  }
  function loadEvents() {
    var t0 = Date.now(), seq = ++n14Reads.serial;
    return n14Read("/ticket/events").then(function (j) {
      if (seq < n14Reads.events) return;
      if (!j || j.ok != null && j.ok !== true || j.error || !n14List(j.events)) throw new Error("events");
      var list = j.events.filter(is14);
      if (list.length > 1 || !list.every(n14EventOK)) throw new Error("event_shape");
      n14Reads.events = seq;
      S.evSeen = true;
      S.evFail = false;
      S.evHidden = !list.length;
      clearTimeout(evAgainT);
      n14Reads.failed = 0;
      if (!list.length) return;
      clkSync(Number(j.now), t0);
      S.events = list.map(noTestTag);
      if (o14On() && S.buy.tier && !o14Tier()) n14Review(S.buy);
      if (S.events.some(seatEv)) seatLoad(function () {}, true);
      ltPriceSync();
      if (!C.demo) try { localStorage.setItem("tk:evs0214:" + C.api, JSON.stringify({ t: Date.now(), ev: S.events })); } catch (e) {}
      try { qSync(); } catch (e) {}
    }).catch(function () {
      if (seq < n14Reads.events) return;
      n14Reads.events = seq;
      S.evFail = true;
      n14LoadAgain();
    });
  }
  function evCache() {
    if (C.demo) return;
    try {
      var o = JSON.parse(localStorage.getItem("tk:evs0214:" + C.api) || "null");
      var age = o && Date.now() - Number(o.t);
      if (o && Array.isArray(o.ev) && o.ev.length === 1 && n14EventOK(o.ev[0]) && age >= 0 && age < 7 * 864e5) S.events = o.ev;
    } catch (e) {}
  }
  function n14Refresh(button) {
    if (S.n14Refreshing || o14Busy()) return;
    S.n14Refreshing = true;
    button.disabled = true;
    var label = button.querySelector(".n14-action > span:first-child, .n14-next") || button;
    var old = label.textContent;
    label.textContent = o14L("正在更新…", "Refreshing…");
    Promise.all([evReload(), loadMine(true)]).then(finish, finish);
    function finish() {
      S.n14Refreshing = false;
      if (button.isConnected) {
        button.disabled = false;
        if (button.getAttribute("data-act") === "n14-refresh" && label.isConnected) label.textContent = old;
      }
      render();
      if (o14On()) o14Sync(true);
      if (n14BuyBlock()) toast(n14BuyBlock());
    }
  }
  /* B565T（CÉON 11/14）：按「更新票券」沒連上（或登入過期）就照實說，不說「票券已更新」 */
  function refreshTx() { var en = sxEN(); if (S.expired && !S.session) return en ? "Your session expired. Please sign in again." : "登入已過期，請重新登入。"; return S.stale || !S.session ? (en ? "No connection — tickets not updated." : "連不上網路，票券沒有更新。") : (en ? "Tickets updated" : "票券已更新"); }
  function loadMine(force, ticketsOnly) {
    if (!S.session) return Promise.resolve();
    if (!force && !S.stale && Date.now() - S.lastFetch < 2500) return Promise.resolve();
    var owner = S.session, account = n14Reads.account, seq = ++n14Reads.serial;
    var current = function () { return n14CurrentSession() && n14Account(owner, account) && seq >= n14Reads.mine; };
    return n14Read("/ticket/mine", { session: owner }).then(function (j) {
      if (!current()) return false;
      n14Reads.mine = seq;
      if (j && j.error === "no_session") { clearSession(); n14ClosePrivate(true); S.expired = true; lsSet("tk:expired", "1"); return; }
      if (!j || j.ok !== true || j.error || !n14List(j.tickets) ||
          !j.tickets.every(function (t) { return !!t.id && !!t.eventId && typeof t.status === "string"; }) ||
          j.email && S.email && String(j.email).trim().toLowerCase() !== String(S.email).trim().toLowerCase()) throw new Error("mine");
      var previous = n14TicketView();
      S.tickets = n14Tickets(j.tickets).map(function (t) { noTestTag(t.event); return t; });
      S.out = n14List(j.transferredOut) ? j.transferredOut : [];
      S.photopass = Array.isArray(j.photopass) ? j.photopass : [];
      S.email = j.email || S.email;
      S.lastFetch = Date.now();
      S.stale = false;
      n14RefreshOpenCode(previous);
      mineSave();
      if (ticketsOnly) return true;
      return mLoadMine().then(function () { if (current()) mineSave(); });
    }).catch(function () {
      if (current()) { n14Reads.mine = seq; S.stale = true; }
      return false;
    });
  }
  /* B563T（開賣前檢查 11/14）：我的票存一份在這支手機（key 是 tk:mine:<後台>，綁這一次登入＋Email）。
     開 App 先顯示上次的票，後台回來再更新；場地收訊差、連不上時，票和入場 QR 照樣開得出來。換帳號、登出、登入過期都會清掉，不會看到別人的票 */
  function mineKey() { return "tk:mine:" + C.api; }
  function mineTail() { return String(lsGet(K.sess) || "").slice(-10); }
  function mineSave() { if (C.demo || !S.session) return; try { localStorage.setItem(mineKey(), JSON.stringify({ s: mineTail(), e: S.email || "", t: Date.now(), tickets: S.tickets, out: S.out || [], pp: S.photopass || [], mo: S.morders || [] })); } catch (e) {} }
  function mineDrop() { try { localStorage.removeItem(mineKey()); } catch (e) {} }
  function mineCache() {   // 開頁時：先把上次存的票放回來（要是同一次登入存的才用）
    if (C.demo) return;
    S.expired = !!lsGet("tk:expired") && !lsGet(K.sess);
    try {
      var o = JSON.parse(localStorage.getItem(mineKey()) || "null"); if (!o) return;
      if (!mineTail() || o.s !== mineTail() || !n14List(o.tickets) ||
          !o.tickets.every(function (t) { return !!t.id && !!t.eventId && typeof t.status === "string"; }) ||
          o.e && lsGet(K.email) && String(o.e).toLowerCase() !== String(lsGet(K.email)).toLowerCase()) { mineDrop(); return; }
      S.tickets = n14Tickets(o.tickets);
      S.out = n14List(o.out) ? o.out : [];
      S.photopass = Array.isArray(o.pp) ? o.pp : [];
      S.morders = n14List(o.mo) ? o.mo : [];
    } catch (e) {}
  }
  function mineSig() { return S.tickets.map(function (t) { return [t.id, t.status, t.ver, t.qr || t.qrUsed || "", t.transferPending ? 1 : 0, t.expired ? 1 : 0].join("~"); }).join("|") + "#" + (S.out || []).length + "#" + (S.morders || []).map(function (o) { return o.tradeNo + (o.pickedAt ? 1 : 0) + o.status; }).join("|") + (S.stale ? "s" : "") + (S.session ? "" : "x"); }   // 票有沒有變（狀態、版本、QR、轉讓中）
  CSS += '.tk-layer .cb-in{margin:12px 0 0;font-size:17px;font-weight:700;line-height:1.45;color:#8fe0b3}.tk-v2-in{position:absolute;z-index:3;left:50%;bottom:84px;transform:translateX(-50%);padding:9px 20px;border-radius:999px;background:#0f7a45;color:#fff;font-size:18px;line-height:1.3;white-space:nowrap}.c14-in{display:table;margin:0 auto 12px;padding:9px 20px;border-radius:999px;background:#0f7a45;color:#fff;font-size:18px;line-height:1.3}.q-in{display:block;color:#0f7a45;font-size:20px;line-height:1.4;text-align:center}.tk-mqr{display:flex;flex-direction:column;align-items:center;gap:4px;margin:0 auto 18px;padding:18px;max-width:300px;border-radius:18px;background:#fff;color:#17130b;text-align:center}.tk-mqr canvas{display:block;width:100%;height:auto;aspect-ratio:1}.tk-mqr b{font-size:20px;line-height:1.4}.tk-mqr span{font-size:18px;line-height:1.4;color:#4a4340}.tk-mqr.is-in b{color:#0f7a45}.tk-sum-mq{margin:16px 20px}.tk-sum-mq p{margin:0;text-align:center;font-size:17px;line-height:1.5}.aw .aw-mq{display:block;width:100%;min-height:50px;margin-top:12px;border-radius:999px;background:#d8bc80;color:#17130b;font-size:17px;font-weight:700}.aw .aw-mq.is-in{background:#0f7a45;color:#fff}';
  /* B642T（CÉON 12/28「內頁全部改成黑色、白色，字是金色，跟外面一樣」）：2/14 購票內頁共用這一套顏色，要調就調這一行 */
  CSS += ':root{--b14-bg:#030304;--b14-pn:#171614;--b14-p2:#24221f;--b14-in:#0d0c0b;--b14-on:#292218;--b14-ink:#efe9df;--b14-soft:#b9b1a4;--b14-line:rgba(214,200,172,.24);--b14-edge:rgba(214,200,172,.42);--b14-gold:#e3bd7d;--b14-red:#ffb39a;--b14-rb:#2d1813;--b14-go:#fdf9f4;--b14-gt:#141210;--b14-off:#2a2825}';
  CSS += 'body:has(.tk-layer:not(.out) .c14-tk) .tk-sheet .tk-box:not(.o14-box){background:var(--b14-pn);border-color:var(--b14-edge)}body:has(.tk-layer:not(.out) .c14-tk) .tk-sheet .tk-box:not(.o14-box) .tk-btn.p:not(.tk-holdbtn){background:var(--b14-go);color:var(--b14-gt)}body:has(.tk-layer:not(.out) .c14-tk) .tk-sheet .tk-box .tk-hint b[style]{color:var(--b14-red)!important}.tk-sheet .o14-box .tk-big .ic.ok{border-color:var(--b14-edge);background:var(--b14-in);color:var(--b14-gold)}:is(.o14 .o14-in,.tk-sheet .o14-box input):-webkit-autofill{-webkit-text-fill-color:var(--b14-ink)!important;caret-color:var(--b14-ink);box-shadow:inset 0 0 0 60px var(--b14-in)!important}.tk-sum:has(.c14-tk) .tk-sum-pd{background:var(--b14-pn);border-color:var(--b14-edge)}.tk-sum:has(.c14-tk) .tk-sum-pd-r span{color:var(--b14-soft)}.tk-sum:has(.c14-tk) .tk-sum-pd-r.st{border-color:var(--b14-line)}.tk-sum:has(.c14-tk) .tk-sum-pd-r.st b{color:var(--b14-gold)}.tk-sum:has(.c14-tk) .tkb-cta:not(.ghost){background:var(--b14-go);color:var(--b14-gt);box-shadow:none;filter:none!important}';
  CSS += '.tk-mnote{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0 0;padding:12px 14px;border-radius:14px;background:rgba(216,188,128,.12);border:1px solid rgba(216,188,128,.4);color:#f4e4c1;font-size:15px;line-height:1.5;text-align:left}#sv3-mine .tk-mnote{margin:0}.tk-mnote .tk-mnote-b{flex:none;min-height:40px;padding:8px 16px;border-radius:999px;border:1px solid rgba(216,188,128,.6);background:rgba(216,188,128,.16);color:#f4e4c1;font-family:inherit;font-size:15px;font-weight:700;line-height:1.2;white-space:nowrap;cursor:pointer}';
  function mineNote() {   // 票夾、SHOP「我的票」上方的一行說明：登入過期／連不上
    var en = sxEN();
    if (S.expired && !S.session) return '<div class="tk-mnote" role="status"><span>' + (en ? "Your login has expired. Please sign in again to see your tickets." : "登入已過期，請重新登入就能看到你的票。") + '</span></div>';
    if (S.stale && S.session) return '<div class="tk-mnote" role="status"><span>' + (S.tickets.length ? (en ? "Can’t reach the network. Showing your last saved tickets." : "連不上網路，先顯示上次的票。") : (en ? "Can’t reach the network. Your tickets can’t be loaded right now." : "連不上網路，暫時讀不到你的票。")) + '</span><button type="button" class="tk-mnote-b" data-act="mine-retry">' + (en ? "Retry" : "重試") + '</button></div>';
    return "";
  }
  /* B563T：轉讓連結記在這支手機，到期為止（一張票一筆）。重開 App、或同時轉好幾張，「看轉讓 QR」都是同一個連結，不會把已經傳給朋友的那個作廢。
     tr 給物件＝記下來；給 null＝刪掉；不給＝只查。回傳這張票還沒到期的那一筆 */
  function trStore(id, tr) {
    var m = {}; try { m = JSON.parse(lsGet("tk:tr") || "null") || {}; } catch (e) {}
    if (tr) m[id] = tr; else if (tr === null) delete m[id];
    Object.keys(m).forEach(function (k) { if (!m[k] || !(m[k].exp > Date.now())) delete m[k]; });
    if (tr !== undefined) lsSet("tk:tr", Object.keys(m).length ? JSON.stringify(m) : null);
    return m[id] || null;
  }
  /* B563T：登出 → 這支手機記住的個人資料全部清掉（姓名、發票、上次周邊的收件資料、付款中的紀錄、寫信的草稿），畫面上填到一半的也清 */
  function logoutWipe() {
    try { if ((JSON.parse(localStorage.getItem("tk:ecpgE") || "null") || {}).evId === "meet-20270214") localStorage.removeItem("tk:ecpgE"); } catch (e) {}
    try { sessionStorage.removeItem("tk:sent"); sessionStorage.removeItem("tk225:bf"); } catch (e) {}
    ["tk:o14", "tk:who", "tk:nick", "tk:inv", "tk:mxlast", "tk:lastorder", "tk:pending", "tk:paying", "dc:paying", "tk:unseen", "tk:otp"].forEach(function (k) { lsSet(k, null); });
    try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf("dearchance:") === 0) localStorage.removeItem(k); } } catch (e) {}
    S.mx = null; S.buy = null; S.pre = {}; S.inv = null; S.o14 = null; S.coDraft = null;
    try { ["name", "phone", "postal", "addr", "email"].forEach(function (k) { if (CX.f) CX.f[k] = ""; }); } catch (e) {}   // 卡包結帳頁填到一半的收件資料
  }
  function drawQR(canvas, value, size, color) { if (!canvas || !window.QRious) return; new QRious({ element: canvas, value: value, size: size * 2, level: "M", background: "#fff", foreground: color || "#111" }); }
  function msg(sel, t, ok) { var m = $(sel); if (m) { m.textContent = sxEN() ? String(t || "") : String(t || "").replace(/(\d) (?=[\u4e00-\u9fff])/g, "$1\u00a0");   /* 「3 分鐘」不從中間斷行；英文版不換，不然翻譯的規則認不出來 */ m.className = "tk-msg" + (ok ? " ok" : ""); } }
  /* B563T（後台 m73）：寄驗證碼／登入被擋下來（同一個網路試太多次＝rate_ip、系統忙線＝otp_unavailable）→ 照實說，不寫成「驗證碼不對」「寄不出去」。其他情況回空字串，照原本的字 */
  function otpErrTx(j) { return j && j.error === "rate_ip" && j.message ? o14L(String(j.message), "Too many attempts on this network. Please try again in 10 minutes.") : j && j.error === "otp_unavailable" ? o14L("系統忙線中，請稍後再試。", "The service is busy. Please try again later.") : ""; }
  /* B638T：驗證碼寄出後，記住 Email 和時間（不記驗證碼）。視窗關掉、去看信、頁面重新載入，5 分鐘內再打開都直接到「填驗證碼」；
     票夾的登入欄（a）和小視窗的登入欄（b：購票、開賣前、取票、收朋友的票）共用這一套 */
  var OTP_I = { a: { em: "#tk-em", w: "#tk-otpwrap", c: "#tk-otp", m: "#tk-lmsg", s: "#tk-send", g: "#tk-login-btn", r: "#tk-re" }, b: { em: "#tk-em2", w: "#tk-otp2wrap", c: "#tk-otp2", m: "#tk-lmsg2", s: "#tk-send2", g: "#tk-login2", r: "#tk-re2" } }, otpT = 0;
  function otpGet() { try { var o = JSON.parse(lsGet("tk:otp") || "null"), d = o ? Date.now() - o.at : -1; return o && o.em && d >= 0 && d < 3e5 ? o : null; } catch (e) { return null; } }
  function otpSet(em, at, dead) { lsSet("tk:otp", em ? JSON.stringify({ em: em, at: at || Date.now(), dead: dead ? 1 : 0 }) : null); }
  function otpOpen() { var o = otpGet(); return o && !o.dead ? o : null; }
  function otpSentTx(em) { return o14L("驗證碼已寄到 " + em + "，5 分鐘內有效。沒看到請找垃圾信件", "Code sent to " + em + ". It works for 5 minutes. Can’t find it? Check spam."); }
  function otpReHTML(id, on) { return '<div class="tk-otpre" id="' + id + '"' + (on ? '' : ' hidden') + '><button type="button" data-otp="re">' + o14L("重新寄送", "Send again") + '</button><button type="button" data-otp="em">' + o14L("換 Email", "Change email") + '</button></div>'; }
  function otpStep(I, on, tx) {   /* on＝填驗證碼那一步：Email 先鎖住，要改按「換 Email」 */
    var em = $(I.em), c = $(I.c); if (!em || !c) return;
    em.__challenge = null; c.readOnly = false; c.removeAttribute("aria-invalid"); $(I.g).disabled = false; $(I.s).disabled = false;
    $(I.w).style.display = on ? "block" : "none"; $(I.s).style.display = on ? "none" : "block"; $(I.g).style.display = on ? "block" : "none"; em.readOnly = !!on; c.value = "";
    var r = $(I.r); if (r) r.hidden = !on; msg(I.m, tx, on); otpTick(); try { (on ? c : em).focus(); } catch (e) {}
  }
  function otpTick() {   /* 一分鐘只能寄一次：還沒到就倒數 */
    clearTimeout(otpT); var o = otpGet(), s = o ? Math.max(0, Math.ceil((o.at + 6e4 - Date.now()) / 1000)) : 0, any = false;
    ["a", "b"].forEach(function (k) { var r = $(OTP_I[k].r), b = r && !r.hidden ? r.querySelector('[data-otp="re"]') : null; if (!b) return; any = true; var x = s ? o14L("重新寄送（" + s + " 秒）", "Send again (" + s + "s)") : o14L("重新寄送", "Send again"); b.disabled = s > 0 || !!(($(OTP_I[k].em) || {}).__challenge); if (b.textContent !== x) b.textContent = x; });
    if (any && s) otpT = setTimeout(otpTick, 1000);
  }
  /* Delivery may continue while the buyer opens mail. Share only an unfinished
     delivery, never an entered code, a verification result or another identity. */
  var n14Mail = null;
  function n14Waiting(em) {
    var job = n14Mail;
    return !!(job && job.em === em && job.version === n14Reads.account &&
      job.owner === S.session && job.stored === lsGet(K.sess));
  }
  function n14Delivery(em, path, data) {
    if (n14Waiting(em)) return n14Mail.wait;
    var job = { em: em, version: n14Reads.account, owner: S.session, stored: lsGet(K.sess) };
    n14Mail = job;
    job.wait = n14Read(path, data).then(function (j) {
      if (n14Mail === job && n14Waiting(em) && lsGet(K.email) === em && j && j.ok === true && j.sent !== false && !j.error) otpSet(em);
      return j;
    }).finally(function () { if (n14Mail === job) n14Mail = null; });
    return job.wait;
  }
  function n14Digits(text) {
    return text.replace(/[０-９]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 65248); });
  }
  function n14CodeInput(e) {
    var field = e.target;
    if (!field || !/^(tk-otp|tk-otp2)$/.test(field.id) || e.isComposing || field.readOnly) return;
    var v = n14Digits(field.value).trim().replace(/^(?:驗證碼|验证码|code)\s*[:：]?\s*/i, "");
    if (/^[0-9 \t\u00a0\u3000-]+$/.test(v)) {
      var next = v.replace(/[ \t\u00a0\u3000-]+/g, "");
      if (next !== field.value) field.value = next;
    }
    var bad = field.value.length > 6 || /[^0-9]/.test(field.value);
    var I = field.id === "tk-otp" ? OTP_I.a : OTP_I.b;
    if (bad) {
      field.__n14Format = true;
      field.setAttribute("aria-invalid", "true");
      msg(I.m, o14L("請只輸入信中的 6 位數字。", "Enter only the six digits from your email."));
    } else if (field.__n14Format) {
      field.__n14Format = false; field.removeAttribute("aria-invalid"); msg(I.m, "");
    }
  }
  document.addEventListener("input", n14CodeInput, true);
  /* Only the form that asked for this response may use it. The same sheet
     can be closed, changed or replaced while the user checks their email. */
  function n14Challenge(I, em, path, data, receive) {
    var el = $(I.em), code = $(I.c), submit = $(I.g), send = $(I.s);
    if (!el || !code || !send || !submit || el.__challenge) return;
    var checking = path === "/ticket/login", wasLocked = el.readOnly, invalidCode = code.readOnly;
    var task = {}, owner = S.session, stored = lsGet(K.sess), version = n14Reads.account;
    var rev = sheetRevision, inSheet = !!(sheetEl && sheetEl.contains(el));
    el.__challenge = task;
    el.readOnly = true;
    code.readOnly = true;
    send.disabled = submit.disabled = true;
    el.removeAttribute("aria-invalid");
    code.removeAttribute("aria-invalid");
    otpTick();
    msg(I.m, checking ? o14L("驗證中…", "Checking…") : o14L("寄送中…", "Sending…"), true);
    function current() {
      if (el !== $(I.em) || code !== $(I.c) || el.__challenge !== task) return false;
      el.__challenge = null;
      el.readOnly = wasLocked;
      code.readOnly = invalidCode;
      send.disabled = false;
      submit.disabled = invalidCode;
      otpTick();
      if (inSheet && (rev !== sheetRevision || !sheetEl.classList.contains("show"))) return false;
      if (version !== n14Reads.account || S.session !== owner || stored !== lsGet(K.sess)) {
        msg(I.m, o14L("帳號已變更，請重新開啟", "Account changed. Reopen to continue."));
        return false;
      }
      return n14RestoreGate(el, em, I.m) && em === el.value.trim().toLowerCase() && (!checking || data.otp === code.value.trim());
    }
    (checking ? n14Read(path, data) : n14Delivery(em, path, data)).then(function (j) {
      if (current()) receive(j || {});
    }, function () {
      if (!current()) return;
      if (!checking && wasLocked && !invalidCode && !otpGet()) otpStep(I, false, "");
      msg(I.m, o14L("連線中斷，請再試一次", "Connection interrupted. Please try again."));
    });
  }
  function otpSend(I, force) {
    var el = $(I.em); if (!el || el.__challenge) return;
    var em = el.value.trim().toLowerCase().replace(/＠/g,"@");
    if (em !== el.value) el.value = em;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || el.validity && el.validity.typeMismatch) {
      el.setAttribute("aria-invalid", "true");
      msg(I.m, em ? o14L("Email 格式不對，請再看一次", "Please check the email address.") : o14L("請先填 Email", "Please enter your email."));
      el.focus(); return;
    }
    el.removeAttribute("aria-invalid");
        var sug = force ? "" : emSuggest(em);
    if (sug) { var bx = $(I.m); if (bx) { bx.className = "tk-msg"; bx.innerHTML = o14L("是不是 ", "Did you mean ") + '<b>' + esc(sug) + '</b>' + o14L("？", "?") + '<span class="tk-emfix"><button type="button" class="tk-btn s" data-otp="fix" data-em="' + esc(sug) + '">' + o14L("改成這個", "Use this") + '</button><button type="button" class="tk-btn g s" data-otp="keep">' + o14L("沒錯，用我打的", "No, keep mine") + '</button></span>'; } return; }
    if (!n14RestoreGate(el, em, I.m)) return;
    el.value = em;
    lsSet(K.email, em);
    var prior = otpGet();
    if (prior && prior.em === em && Date.now() - prior.at < 60000) {
      if (prior.dead) return msg(I.m, o14L("請等候一分鐘再寄一次。", "Wait one minute before sending again."));
      return otpStep(I, true, otpSentTx(em));
    }
    n14Challenge(I, em, "/ticket/otp", { email: em, lang: sxEN() ? "en" : "zh" }, function (j) {
      var o = otpGet(), same = !!o && o.em === em;
      if (j.ok === true && j.sent !== false && !j.error) { otpSet(em); return otpStep(I, true, otpSentTx(em)); }
      if (j.error === "rate") {
        if (same && o.dead) return msg(I.m, o14L("一分鐘內只能寄一次，請稍後再試", "Only one email per minute. Please wait."));
        if (!same) otpSet(em);
        return otpStep(I, true, o14L("剛剛已寄過，請填最新的驗證碼。沒看到請找垃圾信件", "Use the newest code we sent. Can’t find it? Check spam."));
      }
      if (o && o.dead) { $(I.c).readOnly = true; $(I.g).disabled = true; }
      msg(I.m, otpErrTx(j) || o14L("寄不出去，請再試一次", "We could not send it. Please try again."));
    });
  }
  function otpLogin(I, ok) {
    var el = $(I.em), c = $(I.c);
    if (!el || !c || el.__challenge || c.readOnly || $(I.w).style.display === "none") return;
    var em = el.value.trim().toLowerCase(), otp = c.value.trim();
    if (!/^\d{6}$/.test(otp)) {
      c.setAttribute("aria-invalid", "true");
      msg(I.m, o14L("請填信裡的 6 位數驗證碼", "Enter the 6 digits from the email."));
      c.focus(); return;
    }
    if (!n14RestoreGate(el, em, I.m)) return;
    n14Challenge(I, em, "/ticket/login", { email: em, otp: otp }, function (j) {
      if (j.ok !== true || typeof j.session !== "string" || !j.session.trim() ||
          !em || typeof j.email !== "string" || j.email.trim().toLowerCase() !== em) {
        c.value = "";
        if (j.error === "otp_expired") {
          otpSet(em, (otpGet() || {}).at || Date.now() - 6e4, true);
          c.readOnly = true;
          $(I.g).disabled = true;
          otpTick();
          msg(I.m, o14L("驗證碼已失效，請按「重新寄送」", "Code expired. Tap Send again."));
          return;
        }
        c.setAttribute("aria-invalid", "true");
        msg(I.m, otpErrTx(j) || (j.ok === false ?
          o14L("驗證碼不對，請填信裡最新的 6 位數", "Please check the latest 6-digit code.") :
          o14L("登入資料不完整，請重新驗證", "Sign-in not confirmed. Verify again.")));
        c.focus(); return;
      }
      otpSet(null);
      var buying = !S.session && o14On() && S.buy;
      var seen = buying && n14SameRules(buying.n14ReadOnce, buyEvent(buying.evId));
      setSession(j.session, j.email);
      if (seen && S.buy === buying) { buying.tSeen = true; buying.tOk = false; buying.n14ReadOnce = null; }
      hap(20);
      ok(j);
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-otp]") : null; if (!b || b.disabled) return;
    var I = OTP_I[sheetEl && sheetEl.contains(b) ? "b" : "a"], k = b.getAttribute("data-otp"), el = $(I.em);
    if (k === "em") { return otpStep(I, false, ""); }
    if (k === "fix" && el) el.value = b.getAttribute("data-em"); otpSend(I, true);
  });
  document.addEventListener("input", function (e) { if (e.target && e.target.id === "tk-otp" && /^\d{6}$/.test((e.target.value || "").trim())) doLogin(); });   /* 打滿 6 位就登入，跟小視窗那邊一樣 */
  function sendOtp() { otpSend(OTP_I.a); }
  function doLogin() {
    otpLogin(OTP_I.a, function () {
      toast(sxEN() ? "Signed in" : "登入成功"); refresh(true);
      if (S.pendingTransfer) acceptIncoming(S.pendingTransfer);
    });
  }
  /* ---------- 買票／加購：確認卡 → 付款 → 回票夾 ---------- */
  function buyEvent(evId) { return eventById(evId) || (ticketsFor(evId)[0] || {}).event || null; }
  function loggedIn() { return !!(S.session || unlockCreds()); }
  function myEmail() { return S.email || (unlockCreds() || {}).email || lsGet(K.email) || ""; }
  function tierSheet(evId) {
    if (is14(evId)) { S.buyEv = evId; o14Open(null); return; }
    var ev = buyEvent(evId); if (!ev || !ev.tiers) return;
    S.tierEv = evId;
    var rows = ev.tiers.map(function (t) {
      var sold = t.left === 0 || t.onSale === false;
      var perks = (t.perks || []).slice(0, 3).join("・");
      return '<button class="tk-tier' + (sold ? " off" : "") + '"' + (sold ? " disabled" : ' data-sact="tier:' + esc(t.key) + '"') + '>' +
        '<div class="tt"><b>' + esc(t.name) + '</b><span class="pr">NT$' + esc(t.price) + '</span></div>' +
        '<div class="mt">' + (sold ? '<span class="so">已售完</span>' : '剩 ' + (t.left == null ? "—" : t.left) + ' 席') + '</div>' +
        (perks ? '<div class="pk">' + esc(perks) + (t.perks.length > 3 ? " …" : "") + '</div>' : '') + '</button>';
    }).join("");
    sheet('<div class="tk-eyebrow">Choose your ticket</div><h3>選擇票種</h3><div class="tk-hint">' + esc(ev.name || "") + '　每個帳號這場最多 5 張。</div>' +
      '<div class="tk-tierlist">' + rows + '</div><button class="tk-btn g" data-sact="close">關閉</button>');
  }
  function buyConfirm(evId, kind, tier) {
    kind = kind || "meet";
    var ev = buyEvent(evId); if (!ev) return;
    if (kind === "pp" ? !ev.ppKey : !ev.productKey) return;
    if (kind === "meet" && seatEv(ev)) return seatBuy(ev, tier);   // 選位場次：再買一張、票種選單都走座位圖，不走舊的確認彈窗
    if (kind === "meet" && ev.tiers && ev.tiers.length && !tier) return tierSheet(evId);   // 三票種一定要先選票種
    S.buy = { evId: evId, kind: kind, tier: tier || null, otpSent: false };
    confirmSheet();
  }
  function confirmSheet() {
    var b = S.buy; if (!b) return;
    var ev = buyEvent(b.evId), pp = b.kind === "pp";
    var TR = (!pp && b.tier && ev.tiers) ? ev.tiers.filter(function (t) { return t.key === b.tier; })[0] : null;
    var price = pp ? ev.photoPrice : (TR ? TR.price : ev.price);
    var title = pp ? "生日牆合照（PhotoPass）" : (esc(ev.name || "CHANCE") + (TR ? " · " + esc(TR.name) : ""));
    var line = pp ? "《" + esc(ev.name || "") + "》在生日牆與 CHANCE 合照一次" : (md(ev.startAt) + "（" + wk(ev.startAt).slice(-1) + "）" + hm(ev.startAt) + " · " + esc(ev.venue || ""));
    var itemLabel = pp ? "生日牆合照 × 1" : (TR ? esc(TR.name) + " × 1" : "一般入場 × 1");
    var h = '<div class="tk-eyebrow">確認訂單</div><h3>' + title + '</h3>' +
      '<div class="tk-steps"><span class="on">確認</span><i>›</i><span>付款</span><i>›</i><span>' + (pp ? "開通" : "收進我的票") /* B563T（CÉON 11/14）：畫面叫「我的票」，不再寫「票夾」 */ + '</span></div>' +
      '<div class="tk-order"><div class="r"><span>' + esc(line) + '</span></div><div class="r"><span>' + itemLabel + '</span><b>NT$' + esc(price) + '</b></div><div class="r tot"><span>合計</span><b>NT$' + esc(price) + '</b></div></div>';
    if (TR) {
      if (TR.perks && TR.perks.length) h += '<div class="tk-perks"><div class="pt">這個票種享有</div><ul>' + TR.perks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
    }
    if (loggedIn()) {
      h += '<div class="tk-to">' + (pp ? "開通後綁定" : "票會寄到") + ' <b>' + esc(maskEmail(myEmail())) + '</b></div><div class="tk-to dim">這是你登入的帳號，不能改。要換 Email，請先登出，再用另一個 Email 登入。</div>' +   // B499T
        (pp ? '' : '<div class="tk-to dim">你的真實姓名（' + esc(nickHint(TR)) + '）</div>' + nickInput("")) + '<div class="tk-msg" id="tk-bmsg"></div>' +
        '<div class="tk-terms">' + esc(C.terms) + '</div>' +
        '<button class="tk-btn p" data-sact="pay">前往付款 · NT$' + esc(price) + '</button><button class="tk-btn g" data-sact="close">再想想</button>';
    } else {
      h += '<div class="tk-to dim">' + (pp ? "照片會綁在這個 email" : "票會寄到這個 email，也會存進「我的票」") + '</div>' +
        '<input class="tk-in" id="tk-bem" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="你的 email" value="' + esc(lsGet(K.email) || "") + '">' +
        (pp ? '' : '<div class="tk-to dim">你的真實姓名（' + esc(nickHint(TR)) + '）</div>' + nickInput("")) + '<div class="tk-msg" id="tk-bmsg"></div><div class="tk-terms">' + esc(C.terms) + '</div>' +
        '<button class="tk-btn p" data-sact="pay-email">前往付款 · NT$' + esc(price) + '</button><button class="tk-btn g" data-sact="close">取消</button>';
    }
    sheet(h);
    var f = $("#tk-bem");
    if (f) { if (!f.value) setTimeout(function () { f.focus(); }, 60);
      f.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); buyPayEmail(); } }); }
  }

  /* B201：email 常見錯字（gmai.com / yahoo.com.t…）→ 付款前提示一次，不擋 */
  var EM_DOMAINS = ["gmail.com","yahoo.com.tw","yahoo.com","hotmail.com","outlook.com","icloud.com","me.com","msn.com","live.com","pchome.com.tw","kimo.com"];
  function emDist(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    return d[m][n];
  }
  function emSuggest(em) {
    var at = em.lastIndexOf("@"); if (at < 1) return "";
    var dom = em.slice(at + 1).toLowerCase();
    // A real regional mailbox must not be "corrected" to a different destination.
    // These are exemptions only, not new suggestions for unrelated addresses.
    if (EM_DOMAINS.indexOf(dom) >= 0 || /^yahoo\.(?:co|com)\.[a-z]{2}$/.test(dom) ||
        /^(?:qq|mail|email|mac|ymail|gmx|hey)\.com$/.test(dom)) return "";
    var best = "", bd = 3;
    EM_DOMAINS.forEach(function (x) { var dd = emDist(dom, x); if (dd < bd) { bd = dd; best = x; } });
    return best && bd <= 2 ? em.slice(0, at + 1) + best : "";
  }
  function nickHint(T) { return T && T.key === "vvip" && !is14(buyEv()) ? "CHANCE 在海報上署名會用這個名字，請確認寫法" : "請填真實姓名，現場會核對"; }   /* B468T（CÉON 11/09）：稱呼改成真實姓名，現場用姓名＋手機後 4 碼核對 */
  function nickInput(cls, v0) { var v = n14WasEdited("name") ? S.buy.nick : v0 || (S.buy && S.buy.nick) || (n14UseSavedDetails() && lsGet("tk:nick")) || ""; return '<input class="tk-in' + (cls ? " " + cls : "") + '" id="tk-bnick" type="text" maxlength="40" aria-required="true" autocomplete="name" enterkeyhint="next" placeholder="例如：王小明" value="' + esc(v) + '">'; }
  /* B346T：門票要手機（現場用「姓名＋手機後 4 碼」核對；後台 M3 起必填） */
  function phoneInput() { var v = n14WasEdited("phone") ? S.buy.phone : (S.buy && S.buy.phone) || (n14UseSavedDetails() && (lsGet("tk:phone") || meGet().phone)) || ""; return '<input class="tk-in tkb-in" id="tk-bph" type="tel" inputmode="tel" aria-required="true" maxlength="20" autocomplete="tel" enterkeyhint="done" placeholder="例如：0912345678" value="' + esc(v) + '">'; }

  /* B496T（CÉON 11/11）：電子發票（夏米爾企業社開立）。預設寄到購票 Email；也可以存手機條碼、打統一編號、捐贈。門票結帳和周邊結帳共用同一套 */
  function invGetSaved() { return { t: "mail" }; }   /* B572T（CÉON 11/15「留 email 就好」）：電子發票一律寄到 Email，不再讀以前存的手機條碼／統編 */
  function invOpts(t) {
    var en = sxEN(), opt = function (v, zh, e2) { return '<option value="' + v + '"' + (t === v ? ' selected' : '') + '>' + (en ? e2 : zh) + '</option>'; };
    return opt("mail", "寄到 Email", "Email") + opt("bar", "手機條碼", "Mobile barcode") + opt("ubn", "公司統編", "Company tax ID");   /* B571T（CÉON 11/15）：拿掉「捐贈發票」 */
  }
  function invPh(t) { var en = sxEN(); return t === "bar" ? (en ? "e.g. /ABC1234" : "例如：/ABC1234") : t === "ubn" ? (en ? "8-digit tax ID" : "8 碼統一編號") : t === "love" ? (en ? "3–7 digit code" : "3 到 7 碼捐贈碼") : ""; }
  function invLbl(t) { var en = sxEN(); return t === "bar" ? (en ? "Mobile barcode" : "手機條碼") : t === "ubn" ? (en ? "Tax ID" : "統一編號") : (en ? "Donation code" : "捐贈碼"); }
  function invHint(t) {
    var en = sxEN();
    return t === "bar" ? (en ? "Starts with /, 8 characters in total." : "/ 開頭，共 8 碼。") : t === "ubn" ? (en ? "The e-invoice is emailed to you." : "電子發票會寄到你的 Email。") : t === "love" ? (en ? "Enter the charity’s donation code." : "填受贈單位的捐贈碼。") : (en ? "Issued by Xiamier Enterprise and emailed to you after payment." : "付款後由夏米爾企業社開立，寄到你的 Email。");
  }
  function invCheck(x) {   // 回傳 { inv } 或 { err }
    var t = x && x.t || "mail", v = String(x && x.v || "").trim(), en = sxEN();
    if (t === "bar") { v = v.toUpperCase(); if (!/^\/[0-9A-Z+\-.]{7}$/.test(v)) return { err: en ? "Mobile barcode starts with / and has 8 characters" : "手機條碼是 / 開頭、共 8 碼" }; return { inv: { t: t, v: v } }; }
    if (t === "ubn") { if (!/^\d{8}$/.test(v)) return { err: en ? "Tax ID is 8 digits" : "統一編號是 8 碼數字" }; return { inv: { t: t, v: v, n: String(x.n || "").trim().slice(0, 60) } }; }
    return { inv: { t: "mail" } };
  }
  CSS += '.la-seatview{margin-bottom:12px!important}';   /* B577T */
  CSS += '.pv-gold,.la-foot .la-cta.pv-gold,html[data-cta-style] .tk-layer .tkb.la-noir .la-foot .la-cta.pv-gold,.la-noir .la-foot .la-cta.pv-gold{display:flex!important;align-items:center;justify-content:center;gap:8px;width:100%;height:50px!important;min-height:50px!important;margin-top:16px;border:0!important;border-radius:999px!important;background:linear-gradient(180deg,#f3dfb2,#d4b170)!important;color:#1b140c!important;-webkit-text-fill-color:#1b140c;font:700 17px/1 -apple-system,"PingFang TC","Noto Sans TC",sans-serif!important;box-shadow:0 8px 22px rgba(216,180,94,.25)!important}.pv-gold i{font-style:normal;font-size:22px;line-height:1;color:#1b140c!important;-webkit-text-fill-color:#1b140c}.la-foot .la-cta.pv-gold{margin-top:0}';   /* B579T：金色實心按鈕 */
  CSS += '.cdb{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif}.cdb-l{font-size:15px;font-weight:600;color:#e7c98a;letter-spacing:.02em}.cdb-r{display:flex;gap:10px;justify-content:center}.cdb-x{width:74px;height:70px;border-radius:14px;border:1px solid rgba(231,201,138,.55);background:rgba(18,14,12,.85);display:flex;flex-direction:column;align-items:center;justify-content:center}.cdb-x b{font-size:28px;font-weight:700;line-height:1;color:#f3dfb2;font-variant-numeric:tabular-nums}.cdb-x i{font-style:normal;font-size:14px;color:#cdbf9f;margin-top:5px}.sv3-cdb{margin:14px 0 4px}.la-cdb .cdb-x{width:68px;height:62px}.la-cdb .cdb-x b{font-size:25px}';   /* B578T：倒數四格 */
  CSS += '.tk-cd{display:block;font-variant-numeric:tabular-nums;letter-spacing:.02em}.sv3-cd{margin:10px auto 0;text-align:center;font:600 16px/1.3 -apple-system,"PingFang TC",sans-serif;color:#e7c98a}.la-cd-btn{flex-direction:column!important;gap:4px!important;height:auto!important;min-height:58px!important;padding-top:8px!important;padding-bottom:8px!important}.la-cd{font:600 15px/1.2 -apple-system,"PingFang TC",sans-serif;color:#e7c98a}';   /* B576T：倒數 */
  CSS += '.sv3-tag.pre{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-width:none!important;line-height:1.35}';   /* B575T：開賣時間標籤不截斷 */
  CSS += '.tk-inv{display:contents}.tk-inv>input.tkb-in{grid-column:2;margin-top:8px}.tk-inv>[hidden]{display:none!important}';   // B496T：跟其他欄一樣「左欄名、右欄位」
  function invSave(inv) { try { localStorage.setItem("tk:inv", JSON.stringify(inv)); } catch (e) {} }
  function invBlock() {   // 門票結帳頁。B572T：只寄 Email，不給選
    var en = sxEN();
    return '<div class="tk-inv" data-inv><div class="tkb-sec">' + (en ? "E-invoice" : "電子發票") + '</div><div class="tkb-hint" id="tk-inv-h" style="grid-column:2;align-self:center;font-size:15px">' + esc(invHint("mail")) + '</div></div>';
  }

  document.addEventListener("change", function (e) {
    var sel = e.target; if (!sel || sel.id !== "tk-inv-t") return;
    var box = sel.closest("[data-inv]"); if (!box) return;
    var t = sel.value, v = box.querySelector("#tk-inv-v"), n = box.querySelector("#tk-inv-n"), h = box.querySelector("#tk-inv-h"), er = box.querySelector(".tk-ferr");
    if (er) er.remove(); v.classList.remove("err"); v.removeAttribute("aria-invalid");
    v.hidden = t === "mail"; v.value = ""; v.placeholder = invPh(t); v.setAttribute("aria-label", invLbl(t)); v.inputMode = t === "bar" ? "text" : "numeric";
    n.hidden = t !== "ubn"; n.value = ""; if (h) h.textContent = invHint(t);
    S.inv = { t: t };
  }, true);
  document.addEventListener("input", function (e) {   // 打字就記下來：結帳頁重畫時發票欄不會被清掉
    var el = e.target; if (!el || (el.id !== "tk-inv-v" && el.id !== "tk-inv-n")) return;
    var box = el.closest("[data-inv]"), sel = box && box.querySelector("#tk-inv-t"); if (!sel) return;
    if (!S.inv || S.inv.t !== sel.value) S.inv = { t: sel.value };
    S.inv[el.id === "tk-inv-v" ? "v" : "n"] = el.value;
  }, true);
  function invRead() {   // 門票結帳：讀發票欄，錯了標在欄位下面
    var box = document.querySelector(".tk-layer.in [data-inv]") || document.querySelector("[data-inv]"); if (!box || !box.querySelector("#tk-inv-t")) return { inv: { t: "mail" } };   /* B572T：沒有選單＝寄 Email */
    var vEl = box.querySelector("#tk-inv-v"), r = invCheck({ t: box.querySelector("#tk-inv-t").value, v: vEl.value, n: box.querySelector("#tk-inv-n").value });
    var old = box.querySelector(".tk-ferr"); if (old) old.remove(); vEl.classList.remove("err");
    if (r.err) { fieldErr(vEl, r.err, true); return { err: r.err, el: vEl }; }
    S.inv = r.inv; invSave(r.inv); return r;
  }
  function phoneBlock() { return '<label class="tkb-sec" for="tk-bph">手機號碼</label>' + phoneInput() + '<div class="tkb-hint">現場核對用（姓名＋手機後 4 碼），不會公開</div>'; }
  function fieldErr(el, text, quiet) {
    if (!el) { msg("#tk-bmsg", text); return false; }
    var old = el.nextElementSibling; if (old && old.classList && old.classList.contains("tk-ferr")) old.remove();
    var fe = document.createElement("div"); fe.className = "tk-ferr"; fe.setAttribute("role", "alert"); fe.textContent = text; el.insertAdjacentElement("afterend", fe);
    if (el.id) { fe.id = el.id + "-err"; el.setAttribute("aria-describedby", fe.id); }   // B399T：錯誤說明綁欄位，旁白會念原因
    el.classList.add("err"); el.setAttribute("aria-invalid", "true");
    if (!quiet) { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} setTimeout(function () { el.focus(); }, 250); }
    el.addEventListener("input", function h() { el.classList.remove("err"); el.removeAttribute("aria-invalid"); if (fe.parentNode) fe.remove(); if (el.getAttribute("aria-describedby") === fe.id) el.removeAttribute("aria-describedby"); el.removeEventListener("input", h); });
    return false;
  }
  /* B361T：結帳欄位逐一檢查。按付款時全部一起檢查、每個錯的欄位下面寫原因、跳到第一個；離開欄位時也會先提醒 */
  function nickCheck(raw) {
    var v = String(raw || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
    if (!v) return { err: "請填寫你的真實姓名" };
    if (v.length > 40) return { err: o14L("姓名最多 40 個字", "Name can be up to 40 characters") };   /* B638T：外國名字比較長；後台收 40 個字 */
    if (!/[A-Za-z0-9\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/.test(v)) return { err: /\p{L}/u.test(v) ? o14L("請用中文或英文填姓名，和證件一樣", "Please use English letters, as on your passport") : "姓名至少要有一個字（不能只有符號）" };
    return { v: v };
  }
  function phoneCheck(raw) {
    var t = n14Digits(String(raw || "")).trim().replace(/＋/g, "+").replace(/[－−]/g, "-"), dg = t.replace(/\D/g, "");
    if (!dg) return { err: "請填寫手機號碼" };
    if (/[^0-9+\-\s()]/.test(t)) return { err: "手機號碼只能填數字" };
    if (sxEN() && !/^09\d{8}$/.test(dg) && !(t.charAt(0) === "+" && dg.length >= 8 && dg.length <= 15)) return { err: /^09/.test(dg) && dg.length !== 11 ? "Taiwan mobile numbers have 10 digits, starting with 09." : "Not a Taiwan number? Start with your country code, e.g. +81 90 1234 5678." };
    if (t.charAt(0) === "+") return dg.length >= 8 && dg.length <= 15 && !/^886/.test(dg) ? { v: "+" + dg } : /^8860?9\d{8}$/.test(dg) ? { v: "0" + dg.slice(-9) } : { err: "海外號碼請填「+國碼＋號碼」，例如 +852 91234567" };
    if (/^09\d{8}$/.test(dg)) return { v: dg };
    return { err: dg.length < 10 && /^09/.test(dg) ? "手機號碼少了 " + (10 - dg.length) + " 碼（台灣手機是 09 開頭 10 碼）" : dg.length > 10 && /^09/.test(dg) ? "手機號碼多了 " + (dg.length - 10) + " 碼（台灣手機是 09 開頭 10 碼）" : "台灣手機是 09 開頭 10 碼；海外號碼請在前面加「+國碼」" };
  }
  function emailCheck(raw) {
    var em = String(raw || "").trim().toLowerCase().replace(/\s+/g, "");
    if (!em) return { err: "請填寫收票 email" };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return { err: "email 格式不對，再看一下" };
    // B402T（CÉON 11/03）：測試版不再要求「信箱名＋數字」，任何 Email 都能收信
    return { v: em };
  }
  var CO_LBL = { "tk-bem": "收票 email", "tk-bnick": "真實姓名", "tk-bph": "手機號碼" };
  function coCheck(id, quiet) {   // 檢查一個欄位；錯了標在欄位下面
    var el = $("#" + id); if (!el) return { ok: true };
    var r = id === "tk-bem" ? emailCheck(el.value) : id === "tk-bnick" ? nickCheck(el.value) : phoneCheck(el.value);
    var old = el.nextElementSibling; if (old && old.classList && old.classList.contains("tk-ferr")) old.remove();
    el.classList.remove("err"); el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby");
    if (r.err) { fieldErr(el, r.err, true); return { ok: false, el: el, id: id }; }
    return { ok: true, v: r.v };
  }
  function coCheckAll(withEmail) {   // 回傳 null＝全部正確；不然標出全部錯的欄位、跳到第一個
    var ids = (withEmail ? ["tk-bem"] : []).concat(S.buy && S.buy.kind !== "pp" ? ["tk-bnick", "tk-bph"] : []), bad = [], val = {};
    ids.forEach(function (id) { var r = coCheck(id, true); if (!r.ok) bad.push(r); else val[id] = r.v; });
    if (bad.length) {
      coWhoOpen();
      msg("#tk-bmsg", bad.length > 1 ? "還有 " + bad.length + " 項要修正：" + bad.map(function (x) { return CO_LBL[x.id]; }).join("、") : "請修正：" + CO_LBL[bad[0].id]);
      var f = bad[0].el; if (o14On()) { o14Jump(f); return null; } try { f.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} setTimeout(function () { f.focus(); }, 250);
      return null;
    }
    if (S.buy && S.buy.kind !== "pp" && $("#tk-bph")) { var ir = invRead(); if (ir.err) { msg("#tk-bmsg", (sxEN() ? "Please fix: " : "請修正：") + (sxEN() ? "E-invoice" : "電子發票")); try { ir.el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} setTimeout(function () { ir.el.focus(); }, 250); return null; } }   // B496T
    var m = $("#tk-bmsg"); if (m && /要修正|請修正|Please fix/.test(m.textContent)) { m.textContent = ""; m.className = "tk-msg"; }
    return val;
  }
  document.addEventListener("focusout", function (e) {   // 離開欄位就先檢查（空白不吵，按付款時再說）
    var id = e.target && e.target.id; if (!CO_LBL[id] || !String(e.target.value || "").trim()) return;
    var r = coCheck(id, true);
    if (r.ok) { var m = $("#tk-bmsg"); if (m && /要修正|請修正|Please fix/.test(m.textContent)) { var left = Object.keys(CO_LBL).filter(function (k) { var x = $("#" + k); return x && x.classList.contains("err"); }); if (!left.length) { m.textContent = ""; m.className = "tk-msg"; } } }
  }, true);
  function nickOk() {
    var b = S.buy; if (!b || b.kind === "pp") return true;
    if (!$("#tk-bnick")) return true;
    var v = coCheckAll(false); if (!v) return false;
    b.nick = v["tk-bnick"]; lsSet("tk:nick", b.nick);
    if (v["tk-bph"]) { b.phone = v["tk-bph"]; lsSet("tk:phone", b.phone); meSet({ phone: b.phone }); }
    if (o14On()) whoSave(b.nick, b.phone);
    return true;
  }
  function buyPayEmail(force) {
    var el = $("#tk-bem");
    var em = ((el || {}).value || "").trim().toLowerCase().replace(/\s+/g, "");
    var all = coCheckAll(true); if (!all) return;   // B361T：email、稱呼、手機一起檢查
    if (!nickOk()) return;
    var sug = force ? "" : emSuggest(em);
    if (sug) {
      S.buy.sug = sug;
      var box = $("#tk-bmsg");
      if (box) { box.className = "tk-msg on"; box.innerHTML = '是不是 <b>' + esc(sug) + '</b>？<span class="tk-emfix"><button class="tk-btn s" data-sact="em-fix" data-em="' + esc(sug) + '">改成這個</button><button class="tk-btn g s" data-sact="em-keep">沒錯，用我打的</button></span>';
        box.querySelectorAll("[data-sact]").forEach(function (x) { x.addEventListener("click", function () { sheetAct2(x.getAttribute("data-sact")); }); }); }
      return;
    }
    S.buy.email = em; lsSet(K.email, em);
    try { localStorage.setItem("tk:pending", JSON.stringify({ email: em, evId: S.buy.evId, kind: S.buy.kind, t: Date.now() })); } catch (e) {}
    var btn = document.querySelector('[data-sact="pay-email"]'); if (btn) { btn.disabled = true; btn.textContent = "前往綠界付款…"; }
    coBlur();   /* B563T */
    pmBusy(document.querySelector('[data-act="co-pay"]'));   // B385T：沒登入的人走這條，結帳按鈕一樣縮成圓形轉圈
    payNow();
  }
  /* 付款回來但這支手機還沒登入 → 驗證一次，把票收進票夾（錢已經付了，不擋付款） */
  /* B405T（CÉON 11/03：Yahoo 把驗證碼放進垃圾信件，付完錢票夾是空的）：在哪支手機付錢，票就直接進那支手機。
     下單時後台給一把一次性的取票鑰匙（24 小時、用一次）；付款確認後拿它換登入。等滿 20 秒還沒付款 → 「還沒收到付款」；鑰匙不能用 → 退回原本的信箱驗證碼。 */
  /* B433T（CÉON 11/05 手機實測）：付款回來還在確認時蓋黑底等待，不先回結帳頁。只有確定沒付款才回結帳頁（座位和資料還在） */
  var payCoverT = 0;
  function payCover(on) {
    var c = document.getElementById("tk-paycover"), root = document.documentElement;
    clearTimeout(payCoverT);
    if (!on) { if (c) c.remove(); root.classList.remove("tk-paywait"); Array.prototype.forEach.call(document.querySelectorAll('[data-pcwait]'), function (x) { x.disabled = false; x.removeAttribute("data-pcwait"); }); return; }
    /* B528T（mobile-native：手機上回來的頁面要跟離開時一樣，不蓋黑底）：英文版結帳頁已經在畫面上時，不蓋全黑等待，只先鎖住付款按鈕，問完後台再放開 */
    var coL = layerEl("checkout");
    if (coL && !c && coL.getBoundingClientRect().height > 0 && getComputedStyle(coL).display !== "none") { root.classList.add("tk-paywait"); var pbw = coL.querySelector('[data-act="co-pay"]'); if (pbw && !pbw.disabled) { pbw.disabled = true; pbw.setAttribute("data-pcwait", "1"); } payCoverT = setTimeout(function () { payCover(false); }, 45000); return; }
    root.classList.add("tk-paywait"); goShop();   // SHOP 在黑底下先載好場次，沒付款時才回得去結帳頁
    if (window.__skySplashGo) window.__skySplashGo();   // B469T：等待底已經蓋上，開場畫面可以收了
    if (!c) { c = document.createElement("div"); c.id = "tk-paycover"; c.className = "tk-sum-cover tk-paycover"; c.innerHTML = '';   /* B465T（CÉON 11/08）：從綠界回來不出現任何確認畫面，只擋住半秒避免畫面閃 */ document.body.appendChild(c); }
    payCoverT = setTimeout(function () { payCover(false); }, 45000);   // 保險：任何情況都不把人關在等待畫面
  }
  /* Bank return with no signed-in session. The return URL alone cannot
     restore access. Check the order before asking for a single-use claim.
     Never send an email or repeat a payment on page load. */
  function n14RestoreActive(lo, version) {
    var now = lastOrder(lo.evId);
    return !S.session && !lsGet(K.sess) && version === n14Reads.account && n14SameOrder(lo) &&
      now && now.ck === lo.ck && now.amt === lo.amt && now.tier === lo.tier && now.tq === lo.tq;
  }
  function n14RestoreLogin(lo, kind) {
    var title = o14L("登入查看這筆訂單", "Sign in to view this order");
    var note = o14L("請輸入原購票信箱。登入後可確認付款和票券，請勿重複付款。",
      "Use the original purchase email to check the payment and tickets. Please don’t pay again.");
    payCover(false);
    sheet('<h3>' + title + '</h3>' + loginPartHTML(o14L("確認訂單", "Check order"), note) +
      '<button type="button" class="tk-btn g" data-sact="close">' + o14L("稍後再查", "Check later") + '</button>');
    o14Css(); o14Light();
    var input = $("#tk-em2");
    input.__n14Order = { pin: lo, version: n14Reads.account };
    input.value = "";
    bindLogin2(function () {
      closeSheet();
      if (!n14SameOrder(lo)) return n14ReturnToWallet();
      awaitPurchase(lo.evId, kind, lo.t);
    }, n14Identity(lo.email));
  }
  function n14RestoreGate(el, em, message) {
    var expected = el.__n14Order;
    if (!expected) return true;
    if (!n14RestoreActive(expected.pin, expected.version)) {
      n14ReturnToWallet();
      return false;
    }
    if (n14Identity(expected.pin.email) === em) return true;
    msg(message, o14L("請使用原購票信箱", "Please use the original purchase email."));
    el.setAttribute("aria-invalid", "true"); el.focus();
    return false;
  }
  function n14Restore(lo, kind) {
    var version = n14Reads.account;
    if (!lo || !n14RestoreActive(lo, version)) return n14ReturnToWallet();
    if (!lo.ck || typeof lo.ck !== "string") return n14RestoreLogin(lo, kind);
    payCover(false);
    sheet('<h3 role="status">' + o14L("正在確認付款", "Checking payment") + '</h3>' +
      '<div class="tk-hint">' + o14L("請稍候，不用再付一次。", "Please wait. Don’t pay again.") + '</div>' +
      '<button type="button" class="tk-btn g" data-sact="close">' + o14L("稍後再查", "Check later") + '</button>');
    o14Css(); o14Light();
    var rev = sheetRevision;
    function active() {
      if (rev !== sheetRevision || !sheetEl || !sheetEl.classList.contains("show")) return false;
      if (n14RestoreActive(lo, version)) return true;
      n14ReturnToWallet();
      return false;
    }
    function fallback() { if (active()) n14RestoreLogin(lo, kind); }
    n14Read("/ticket/order", { no: lo.no, email: lo.email }).then(function (j) {
      if (!active()) return;
      var status = j && j.ok === true && n14OrderReply(j.order, lo);
      if (!status || !status.paid || status.late || status.dup) return fallback();
      n14Read("/ticket/claim-order", { no: lo.no, email: lo.email, key: lo.ck }).then(function (r) {
        if (!active()) return;
        function consistent(details) {
          if (!details || typeof details !== "object" || Array.isArray(details)) return false;
          var proof = n14OrderReply(Object.assign({ paid: true }, details), lo);
          return !!(proof && proof.paid && !proof.dup && !proof.late);
        }
        if (!n14ProfileMatches(r, n14Identity(lo.email)) || typeof r.session !== "string" || !r.session.trim() ||
            !consistent(r) || r.order != null && !consistent(r.order)) return fallback();
        var saved = lastOrder(lo.evId);
        delete saved.ck; lsSet("tk:lastorder", JSON.stringify(saved));
        try {
          var pending = JSON.parse(lsGet("tk:pending") || "null");
          if (pending && pending.no === lo.no) lsSet("tk:pending", null);
        } catch (e) {}
        setSession(r.session, r.email);
        closeSheet();
        awaitPurchase(lo.evId, kind, lo.t);
      }, fallback);
    }, fallback);
  }
  function claimByKey(evId, kind, lo, sure) {
    if (!sure && lo && lo.no && lo.email && !C.demo) {   // B465T：先不出畫面，背景問一次；沒付就直接回結帳頁
      var q = { kind: "ticket", evId: evId, startMs: lo.t || Date.now(), no: lo.no, email: lo.email, tier: lo.tier || "", mc: lo.mc || "", mq: lo.mq || 0, amt: lo.amt || 0 };
      S.confirming = q;
      return apiT("/ticket/order", { no: lo.no, email: lo.email }).then(function (j) { return j && j.ok && j.order ? j.order : null; }).catch(function () { return null; }).then(function (os) {
        if (S.confirming !== q) return; S.confirming = null;
        if (os && os.paid === false && !os.payFailed) return backUnpaid(q, function () { claimByKey(evId, kind, lo, true); });
        claimByKey(evId, kind, lo, true);
      });
    }
    var o = { kind: "ticket", evId: evId, startMs: lo.t || Date.now(), no: lo.no, email: lo.email, tier: lo.tier || "", mc: lo.mc || "", mq: lo.mq || 0, amt: lo.amt || 0 };
    S.confirming = o; payCover(true);
    sheet(is14(o.evId) ? p14Chk(o.evId) : '<div class="tk-big"><div class="tk-spin"></div><div class="tk-eyebrow">Checking</div><h3>正在確認付款，請稍等一下。</h3>' + (o.kind === "merch" ? '' : '<div class="tk-hint">我們正在為你準備這次的相遇。</div>') + '<div class="tk-hint">綠界已經付款的話，通常幾秒內就會確認，別關掉這個畫面。</div></div>');
    var rev = sheetRevision, t0 = Date.now();
    (function again(first) { setTimeout(function () {
      if (sheetRevision !== rev || S.confirming !== o) return;
      apiT("/ticket/claim-order", { no: lo.no, email: lo.email, key: lo.ck }, 8000).then(function (j) { return j || {}; }).catch(function () { return {}; }).then(function (j) {
        if (sheetRevision !== rev || S.confirming !== o) return;
        if (j.ok && j.session) {
          S.confirming = null; setSession(j.session, j.email); hap(20);
          try { var l2 = JSON.parse(localStorage.getItem("tk:lastorder") || "null"); if (l2 && l2.no === lo.no) { delete l2.ck; localStorage.setItem("tk:lastorder", JSON.stringify(l2)); } localStorage.removeItem("tk:pending"); } catch (e) {}
          closeSheet(); return awaitPurchase(evId, kind);
        }
        if (j.error === "not_paid") return apiT("/ticket/order", { no: lo.no, email: lo.email }).then(function (r) { return !!(r && r.order && r.order.payFailed); }).catch(function () { return false; }).then(function (pf) {
          if (sheetRevision !== rev || S.confirming !== o) return;
          if (pf) { S.confirming = null; o.failed = true; return unpaidSheet(o); }   // 綠界說失敗：馬上講，不用等 20 秒
          return backUnpaid(o, function () { claimByKey(evId, kind, lo, true); });   // B463T：沒付就直接回結帳頁，背景再確認
        });
        S.confirming = null;
        claimSheet(evId, kind);   // 鑰匙用過／過期／連不上 → 用信箱驗證碼
      });
    }, first ? 0 : CONFIRM_STEP); })(true);
  }
  function claimSheet(evId, kind) {
    var p = {}; try { p = JSON.parse(localStorage.getItem("tk:pending") || "{}"); } catch (e) {}
    var em = p.email || lsGet(K.email) || "";
    S.claim = { evId: evId, kind: kind, email: em };
    openLayer("wallet"); payCover(false);
    sheet('<div class="tk-big"><div class="ic ok">✓</div><div class="tk-eyebrow">Almost there</div><h3>最後一步：收進「我的票」</h3>' +
      '<div class="tk-hint">付款成功後，' + (kind === "pp" ? "開通通知" : "電子票") + '會寄到 <b>' + esc(maskEmail(em) || "你的信箱") + '</b></div></div>' +
      '<div class="tk-hint" id="tk-cpay"></div>' +
      '<div class="tk-to dim">我們會寄 6 位數驗證碼到同一個信箱，輸入後票就收進這支手機。</div>' +
      '<div class="tk-to dim">沒收到？看一下垃圾信件（Yahoo、Hotmail 常會放在那裡），或按「重寄」。</div>' +
      '<input class="tk-in" id="tk-cotp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" placeholder="6 位數驗證碼">' +
      '<div class="tk-msg" id="tk-cmsg"></div>' +
      '<button class="tk-btn p" data-sact="claim-verify">收進「我的票」</button>' +
      '<button class="tk-btn g" data-sact="claim-resend">沒收到？重寄</button>' +
      '<button class="tk-btn g" data-sact="close">稍後再說（票在信箱裡，不會不見）</button>');
    var o = $("#tk-cotp");
    if (o) { setTimeout(function () { o.focus(); }, 80);
      o.addEventListener("input", function () { if (o.value.replace(/\D/g, "").length === 6) claimVerify(); }); }
    if (em) claimSend(true);
    orderStatus(evId).then(function (os) { var c = $("#tk-cpay"); if (!c || !os) return; S.ost = os; c.textContent = os.paid ? "✓ 付款已確認" : "還在確認付款；綠界付款成功後，幾秒內會更新。"; });   /* B357T */
  }
  function claimSend(silent) {
    var c = S.claim || {}; if (!c.email) return msg("#tk-cmsg", "找不到你的 email，請到「我的票」登入");
    if (!silent) msg("#tk-cmsg", "寄送中…", true);
    api("/ticket/otp", { email: c.email }).then(function (j) {
      if (!j.ok) return msg("#tk-cmsg", otpErrTx(j) || (j.error === "rate" ? "一分鐘內只能寄一次，稍等再按" : "寄不出去，再試一次"));   /* B563T */
      msg("#tk-cmsg", "驗證碼已寄到 " + maskEmail(c.email) + "，沒看到請找垃圾信件", true);
    }).catch(function () { msg("#tk-cmsg", "連不上伺服器"); });
  }
  function claimVerify() {
    var c = S.claim || {}; if (c.busy) return;
    var otp = (($("#tk-cotp") || {}).value || "").replace(/\D/g, "");
    if (otp.length !== 6) return msg("#tk-cmsg", "驗證碼是 6 位數");
    c.busy = true; msg("#tk-cmsg", "驗證中…", true);
    api("/ticket/login", { email: c.email, otp: otp }).then(function (j) {
      c.busy = false;
      if (!j.ok) return msg("#tk-cmsg", otpErrTx(j) || (j.error === "otp_expired" ? "驗證碼過期了，按重寄" : "驗證碼不對"));   /* B563T */
      setSession(j.session, j.email); hap(20);
      try { localStorage.removeItem("tk:pending"); } catch (e) {}
      closeSheet(); awaitPurchase(c.evId, c.kind);
    }).catch(function () { c.busy = false; msg("#tk-cmsg", "連不上伺服器"); });
  }
  function buyOtpSend() {
    var em = (($("#tk-bem") || {}).value || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return msg("#tk-bmsg", "email 格式不對");
    S.buy.email = em; lsSet(K.email, em); msg("#tk-bmsg", "寄送中…", true);
    api("/ticket/otp", { email: em }).then(function (j) {
      if (!j.ok) return msg("#tk-bmsg", otpErrTx(j) || (j.error === "rate" ? "一分鐘內只能寄一次，等一下再按" : "寄不出去，再試一次"));   /* B563T */
      S.buy.otpSent = true; confirmSheet(); msg("#tk-bmsg", "驗證碼已寄到 " + em + "，沒看到請找垃圾信件", true);
    }).catch(function () { msg("#tk-bmsg", "連不上伺服器"); });
  }
  function buyVerifyPay() {
    var em = S.buy.email || (($("#tk-bem") || {}).value || "").trim().toLowerCase();
    var otp = (($("#tk-botp") || {}).value || "").trim();
    if (otp.length !== 6) return msg("#tk-bmsg", "驗證碼是 6 位數");
    msg("#tk-bmsg", "驗證中…", true);
    api("/ticket/login", { email: em, otp: otp }).then(function (j) {
      if (!j.ok) return msg("#tk-bmsg", otpErrTx(j) || (j.error === "otp_expired" ? "驗證碼過期了，按重寄" : "驗證碼不對"));   /* B563T */
      setSession(j.session, j.email); hap(20); payNow();
    }).catch(function () { msg("#tk-bmsg", "連不上伺服器"); });
  }
  /* ---------- P1：站內付 2.0 付款面板 ---------- */
  var ECPG = { sdk: null };
  /* P6（CÉON 12/05「要，加上去」）：綠界刷卡欄位更好填——
     1. 標上 iPhone 認得的卡片欄位（autocomplete），可以自動填卡、掃描卡片；
     2. 卡號打滿 16 碼自動跳到有效期限，期限打滿 4 碼自動跳到安全碼。
     欄位是綠界畫的、會重畫（例如改選「輸入其他卡號」），所以每次聚焦或輸入時再補標記。 */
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
      setTimeout(function () {   // 等綠界自己把空格、斜線排好再看位數
        if (t === card() && digits(t) === 16) go(exp());
        else if (t === exp() && digits(t) === 4) go(cvc());
      }, 0);
    }, true);
  }
  /* P7（CÉON 12/05「照這樣改」＝Figma C、D）：
     C：上面一張金色卡片，跟著打的卡號（只露末四碼）、有效期限、英文姓名出現；銀行名稱用綠界查到的（.ecpay-card-detail），卡別看卡號開頭。
     D：記住的卡一列一列選（右邊圓圈），最後一列「＋ 用其他卡」；背後其實是去改綠界那個下拉選單。 */
  function ecpgBrand(d) {
    if (/^4/.test(d)) return "VISA";
    if (/^(5[1-5]|2[2-7])/.test(d)) return "Mastercard";
    if (/^35/.test(d)) return "JCB";
    if (/^3[47]/.test(d)) return "AMEX";
    if (/^62/.test(d)) return "UnionPay";
    return "";
  }
  function ecpgDress(sh, en) {
    var box = sh.querySelector("#ECPayPayment"), rows = sh.querySelector(".ecpg-rows");
    var q = function (s) { return box.querySelector(s); };
    var num = sh.querySelector(".ecpg-num"), brand = sh.querySelector(".ecpg-brand"), bank = sh.querySelector(".ecpg-bank"), nm = sh.querySelector(".ecpg-nm"), ex = sh.querySelector(".ecpg-ex");
    var sel = function () { return q("select#CardID") || q("select.ecpay-CardList"); };
    var paint = function () {
      var no = q('input[name="CardNo"]'), d = String(no && no.value || "").replace(/\D/g, ""), h = "";
      for (var i = 0; i < 16; i++) { if (i && i % 4 === 0) h += '<span class="sp"></span>'; h += '<span' + (i < d.length ? ' class="on"' : "") + ">" + (i < d.length && i >= 12 ? d[i] : "•") + "</span>"; }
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
      var s = sel();   // 有記住的卡 → 看下拉選單選了哪個（"0"＝輸入其他卡號）；沒有記住的卡 → 一定是輸入新卡
      sh.classList.toggle("ecpg-new", s ? s.value === "0" : !!q('input[name="CardNo"]'));
      paint();
    };
    var s0 = sel(), saved = s0 ? [].filter.call(s0.options, function (o) { return o.value && o.value !== "0"; }) : [];
    if (saved.length) {
      var h = '<div class="ecpg-lbl">' + (en ? "Pay with" : "付款方式") + "</div>";
      saved.forEach(function (o) {
        var t = String(o.textContent || ""), l4 = (t.match(/(\d{4})/) || [])[1] || "", bk = t.replace(/末四碼|\d{4}/g, "").trim();
        h += '<button type="button" role="radio" class="ecpg-row" data-v="' + esc(o.value) + '"><span class="ecpg-chip"></span><span class="ecpg-rt"><b>' + esc(bk || (en ? "Card" : "信用卡")) + " •••• " + esc(l4) + "</b><i>" + (en ? "Card you used last time" : "上次用的卡") + '</i></span><span class="ecpg-radio"></span></button>';
      });
      h += '<button type="button" role="radio" class="ecpg-row" data-v="0"><span class="ecpg-chip plus">＋</span><span class="ecpg-rt"><b>' + (en ? "Use another card" : "用其他卡") + '</b></span><span class="ecpg-radio"></span></button>';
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
  /* P9（CÉON 12/05 在主線選定：E 的明細加進原本的購買成功頁，不另外跳一頁）：
     付款時記下的這筆（tk:ecpgE：訂單編號、付款方式、座位、金額）；訂單編號對得上才用，對不上就不顯示 */
  function ecpgPaidInfo(evId, no) {
    var e = null; try { e = JSON.parse(localStorage.getItem("tk:ecpgE") || "null"); } catch (x) {}
    return e && e.evId === evId && no && e.no === no && Date.now() - (e.t || 0) < 6 * 3600e3 ? e : null;
  }
  /* Only the 2/14 test checkout. The carrier of the return URL is not proof of payment. */
  function n14TestApi() {
    return TKAPI === "test" && (C.api === "https://the-sky-ost-api-test.anthonywen0693.workers.dev" ||
      location.hostname === "localhost" && C.api === location.origin + "/tkapi");
  }
  /* 付款頁和銀行驗證頁都在綠界自己的網域，但不只一個網址（測試環境的銀行驗證頁是 cc-stage.ecpay.com.tw）。只開 https 的綠界網域。 */
  function n14BankUrl(next) {
    try {
      var url = new URL(next);
      if (url.username || url.password || url.port || url.protocol !== "https:") return "";
      return /^(?:[a-z0-9-]+\.)+ecpay\.com\.tw$/.test(url.hostname) ? url.href : "";
    } catch (e) { return ""; }
  }
  /* said：這些回覆碼的內容也要讀。後台拒絕時（卡被拒、名額沒了、上一筆已經付過）原因寫在裡面；丟掉的話，明明沒扣款也會變成「不知道結果」。 */
  // A confirmed disconnect BEFORE fetch can safely stop a submission. After
  // dispatch only the payment provider can resolve the outcome.
  var n14LinkLost = false, n14LinkEpoch = 0;
  window.addEventListener("offline", function () { n14LinkLost = true; n14LinkEpoch++; });
  window.addEventListener("online", function () { n14LinkLost = false; });
  function n14UnclearPayment(o) {
    return !!(o && (o.pending || o.unknown || o.processing || o.uncertain ||
      /^(pending|processing|unknown|uncertain)$/i.test(o.status || "") ||
      /^(pending|processing|unknown|uncertain)$/i.test(o.ticket || "") ||
      o.paid === false && (o.ticket === "issued" || o.ticketIds && o.ticketIds.length)));
  }
  function n14PaymentError(status, o) {
    if (!o || o.ok !== false || o.paid != null && o.paid !== false || o.threeD || o.ticket === "issued" ||
        o.ticketIds && o.ticketIds.length || n14UnclearPayment(o) || n14UnclearPayment(o.order) ||
        o.order && (o.order.paid || o.order.ticket === "issued" || o.order.ticketIds && o.order.ticketIds.length)) return false;
    // A suggested alternative card is not proof when the payload also
    // describes an authorization, a pending ticket or a successful charge.
    function conflict(x) {
      return x && (x.charged || x.authorized || x.approved || x.success || x.paidAt || x.threeD ||
        /處理中|確認中|待確認|已授權|已付款|已扣款|尚未扣款|pending|processing|already paid|approved|authorized|already charged/i.test(x.message || "") ||
        x.status != null && !/^(declined|rejected|failed|expired|soldout|dup|replaced|unavailable|canceled|cancelled)$/i.test(x.status) ||
        x.ticket != null && x.ticket !== "failed");
    }
    if (conflict(o) || conflict(o.order)) return false;
    if (status === 409) return typeof o.error === "string" && /^(expired|soldout|dup|replaced)$/.test(o.error);
    if (status === 503) return o.error === "unavailable";
    // Only a complete decline response in the checkout's two languages
    // qualifies. Extra clauses and new bank wording go through order status.
    if (status !== 402 || o.error || typeof o.message !== "string" ||
        o.payFailed != null && o.payFailed !== true || o.order && o.order.payFailed != null && o.order.payFailed !== true) return false;
    var msg = o.message.trim().replace(/\s+/g, " ");
    var zhReason = /^(?:本次|這筆)?(?:銀行|發卡銀行|發卡行|信用卡|卡片|刷卡|付款|交易)(?:拒絕(?:交易|授權|付款)?|未通過|授權失敗|未成功|失敗|被拒絕?)(?:[，, ]+(?:沒有|並未)扣款)?(?:[。，, ]+(?:請|可以)換一張(?:信用)?卡(?:再試)?)?[。！!]?$/;
    // A request to contact the issuer or an unfinished challenge by itself
    // is not a decline. Require an explicit refusal and no additional text.
    if (/^(?:本次交易未通過|發卡銀行拒絕交易|銀行拒絕(?:交易|授權))(?:[，,。 ]+請?洽發卡銀行查詢|[（(]3D *驗證未完成[）)])(?:[。，, ]+(?:可以|請)換一張(?:信用)?卡再試)?[。！!]?$/.test(msg) ||
        /^(?:Your )?(?:card|transaction) was declined\. (?:Please )?contact your (?:card issuer|bank)\.?$/i.test(msg)) return true;
    return zhReason.test(msg) || /^(?:請|可以)換一張(?:信用)?卡(?:再試)?[。！!]?$/.test(msg) ||
      /^(?:(?:your |the )?(?:card|payment|transaction) (?:was |has been |is )?(?:declined|rejected)(?:[.,] (?:please )?(?:try|use) (?:a different|another) card)?|(?:please )?(?:use|try) (?:a different|another) card)[.!]?$/i.test(msg);
  }
  // Only /create can use this contract. Some stage inventory refusals are
  // just {ok:false, message}. Never echo server text, or use it as a bank result.
  function n14ReservationNote(status, o) {
    if (status !== 400 && status !== 409 && status !== 422 || !o || o.ok !== false ||
        Object.keys(o).length !== 2 || typeof o.message !== "string" || !o.message.trim() ||
        o.message.length > 220 || /[<>]/.test(o.message)) return null;
    var message = o.message.trim().replace(/\s+/g, " ").replace(/[.!。！]$/, "");
    var sold = /^(1V1(?: *席)?|前區|後區|Front Standing|Back Standing) *(?:已完售|已售完|(?:is )?sold out)$/i.exec(message);
    if (sold) return { ok:false, error:"soldout", refusedTier:/^1V1/i.test(sold[1]) ? "vvip" : /^(前區|front)/i.test(sold[1]) ? "vip" : "ga" };
    if (/^(?:這場活動已經結束|This event has ended)$/i.test(message)) return { ok:false, error:"event_ended" };
    var paused = /^(?:(1V1(?: *席)?|前區|後區|Front Standing|Back Standing) *)?(?:尚未開賣|(?:is )?not on sale yet)$/i.exec(message);
    if (paused) return { ok:false, error:"not_on_sale", early:true,
      refusedTier:!paused[1] ? "" : /^1V1/i.test(paused[1]) ? "vvip" : /^(前區|front)/i.test(paused[1]) ? "vip" : "ga" };
    var stock = /^現在只剩 *([1-5]) *張可以買$/.exec(message);
    if (stock) return { ok:false, error:"stock", remaining:Number(stock[1]) };
    if (/^這些票都有人在付款，請稍後再試$/.test(message)) return { ok:false, error:"held" };
    return { ok:false, error:"reservation_refused" };
  }
  function n14Request(path, init, ms, said) {
    if (!n14TestApi()) return Promise.reject(new Error("stage_required"));
    /* Cover the body read too. An interrupted response after /pay goes to status, never to a resubmission. */
    return new Promise(function (ok, fail) {
      var ac = window.AbortController ? new AbortController() : null;
      if (ac) init.signal = ac.signal;
      init.redirect = "error";
      var tm = setTimeout(function () { if (ac) ac.abort(); fail(new Error("timeout")); }, ms);
      fetch(C.api + path, init).then(function (r) {
        if (r.redirected || r.status !== 200 && !(said && said.test(r.status))) throw new Error("response");
        return r.text().then(function (text) {
          // Never turn a gateway error into a new payment, a bank form or a refund promise.
          if (r.status === 200) {
            if (path === "/ticket/order" && n14UnclearPayment(JSON.parse(text))) throw new Error("response");
            if (path === "/ecpg/pay") {
              var result = JSON.parse(text);
              if (!result || result.ok !== true) throw new Error("response");
            }
            return text;
          }
          if (path !== "/ecpg/pay" && path !== "/ecpay/create") return text;
          // A creation failure is distinct from a submitted card authorization.
          // Never display gateway HTML or let it start a payment.
          if (path === "/ecpay/create" && r.status >= 500) {
            var reason;
            try { reason = JSON.parse(text); } catch (ignore) {}
            if (reason && reason.ok === false && !reason.ecpg && !reason.paid && !reason.threeD &&
                !reason.error && !n14UnclearPayment(reason) && /忙碌|busy/i.test(reason.message || ""))
              throw new Error("create_busy");
            throw new Error("create_gateway");
          }
          var o = JSON.parse(text);
          if (!o || o.ok !== false || o.error != null && typeof o.error !== "string" ||
              o.ecpg || o.threeD || o.paid && o.error !== "prev_paid") throw new Error("response");
          // Only these two complete non-forwarding replies from the stage payment
          // endpoint are eligible for an immediate *previous order check*. An
          // HTTP code alone, missing fields, or mixed signals still require lookup.
          if (path === "/ecpg/pay" && Object.keys(o).length === 2 &&
              (r.status === 404 && (o.message === "找不到這筆付款，請重新按付款。還沒扣款。" ||
                  o.message === "We could not find this payment. You were not charged. Please close this and try again.") ||
               r.status === 409 && (o.message === "這筆付款已經取消，請重新按付款。還沒扣款。" ||
                  o.message === "This payment was cancelled. You were not charged. Please close this and try again."))) {
            return JSON.stringify({ ok:false, error:"recheck_previous" });
          }
          if (path === "/ecpg/pay" && !n14PaymentError(r.status, o)) throw new Error("response");
          if (path === "/ecpay/create" && !o.error) {
            var refusal = n14ReservationNote(r.status, o);
            if (refusal) return JSON.stringify(refusal);
          }
          if (path === "/ecpay/create" && (!o.error || o.error === "prev_paid" && r.status !== 409 ||
              /<\s*form\b/i.test(text))) throw new Error("response");
          return text;
        });
      }).then(function (text) { clearTimeout(tm); ok(text); }, function (e) { clearTimeout(tm); fail(e); });
    });
  }
  /* One checkout for this show per browser profile. A short-lived fallback is
     advisory only. The order service remains authoritative across devices. */
  function n14SingleCheckout() {
    var key = "tk:0214:test:checkout", id = Date.now() + "-" + Math.random().toString(36).slice(2);
    var unlock, heartbeat, fallback = false, closed = false, native = false, attached = null;
    function mark() {
      try { return JSON.parse(lsGet(key) || "null") || {}; } catch (e) { return {}; }
    }
    function valid() { return !closed && (native || fallback && mark().id === id); }
    function renew() { lsSet(key, JSON.stringify({ id: id, until: Date.now() + 12000 })); }
    function finish() {
      if (closed) return;
      closed = true; clearInterval(heartbeat);
      window.removeEventListener("pagehide", finish);
      if (fallback && mark().id === id) lsSet(key, null);
      if (unlock) unlock();
    }
    function monitor() {
      window.addEventListener("pagehide", finish);
      heartbeat = setInterval(function () {
        if (!valid() || attached && (!attached.isConnected || attached.__closed)) return finish();
        if (fallback) renew();
      }, 3500);
    }
    function reserve() {
      var stamp = mark(), dt = stamp.until - Date.now();
      if (stamp.id && dt > 0 && dt < 16000) return Promise.resolve(false);
      fallback = true; renew();
      if (!valid()) return Promise.resolve(false);
      monitor();
      // On engines without Web Locks, yield before checking the owner again.
      return new Promise(function (resolve) { setTimeout(function () { resolve(valid()); }, 80); });
    }
    function acquire() {
      try {
        if (!navigator.locks || !navigator.locks.request) return reserve();
        return new Promise(function (resolve) {
          navigator.locks.request(key, { mode: "exclusive", ifAvailable: true }, function (lock) {
            if (!lock || closed) { resolve(false); return; }
            native = true; monitor();
            return new Promise(function (release) { unlock = release; resolve(true); });
          }).catch(function () { resolve(false); });
        });
      } catch (e) { return Promise.resolve(false); }
    }
    return {
      acquire: acquire, valid: valid, finish: finish, track: function (sh) { attached = sh; },
      settle: function () { if (!attached || !attached.isConnected || attached.__closed) finish(); }
    };
  }
  function n14Occupied() {
    return o14L("請回原分頁完成付款。若已關閉，請稍候再試。", "Finish checkout in the other tab. If you closed it, try again shortly.");
  }
  function n14LoadOrder(req, gate, active) {
    return gate.acquire().then(function (mine) {   // 剛收掉的刷卡面板慢一點點才放開：等一下再試一次，真的開著兩個分頁才擋
      return mine || new Promise(function (ok) { setTimeout(ok, 400); }).then(gate.acquire);
    }).then(function (available) {
      if (!available || !gate.valid() || !active()) throw new Error("another_tab");
      return n14Request("/ecpay/create", req, 15000, /^[45]/);
    });
  }
  function n14OfferSnapshot(ev, b) {
    var t = o14Tier(), q = Number(b.tq || 1);
    if (!n14TestApi() || n14BuyBlock() || !ev || !t || !n14CurrentSession() || b.n14Checking || b.n14Releasing || b.n14ReleaseNote || !b.tSeen || !b.tOk || !Number.isSafeInteger(q) ||
        q < 1 || !tierBuyable(ev, t) || q > o14Cap(ev, t) || b.n14Offer !== n14Quote(t, b)) return null;
    return Object.freeze({ amount: coTotal(ev, t, b), qty: q, tier: b.tier, title: o14Name(t), eventId: ev.id, session: S.session,
      beforeIds: S.lastFetch && !S.stale ? ticketsFor(ev.id).map(function (t) { return t.id; }) : null, at: Date.now() });
  }
  function n14Count(x) {
    if (typeof x !== "number" && (typeof x !== "string" || !/^[1-9][0-9]*$/.test(x))) return 0;
    return Number.isSafeInteger(Number(x)) && Number(x) > 0 ? Number(x) : 0;
  }
  function n14Fields(o, ref, no) {
    return !!(o && typeof o === "object" && !Array.isArray(o) &&
      (o.no == null || o.no === no) && (o.orderNo == null || o.orderNo === no) && (o.tradeNo == null || o.tradeNo === no) &&
      (o.eventId == null || o.eventId === ref.eventId) && (o.evId == null || o.evId === ref.eventId) &&
      (o.amount == null || n14Count(o.amount) === ref.amount) &&
      (o.tq == null || n14Count(o.tq) === ref.qty) && (o.qty == null || n14Count(o.qty) === ref.qty) &&
      (o.tier == null || o.tier === ref.tier));
  }
  function n14ReceiptOK(o, snap) {
    return !!(o && n14Count(o.amount) === snap.amount && n14Count(snap.amount) && n14Fields(o, snap, o.no));
  }
  function n14StageError(j, snap) {
    var g = j && j.ecpg;
    if (!g || g.server !== "Stage" || ECPG.sdk && ECPG.source !== "Stage")
      return o14L("已停止付款。這裡只開放綠界測試環境。", "Stopped. Only ECPay’s test environment is allowed here.");
    if (!n14Count(g.holdLeft) || Number(g.holdLeft) > 900000)
      return o14L("無法確認保留時間，尚未送出付款。請更新票況後再試。", "Could not verify the hold time. No payment sent. Refresh availability to try again.");
    if (!snap || j.ok !== true || j.error || g.error || j.paid != null && j.paid !== false ||
        g.paid != null && g.paid !== false || g.payFailed || j.payFailed || g.ok != null && g.ok !== true ||
        j.email != null && n14Identity(j.email) !== n14Identity(myEmail()) ||
        g.email != null && n14Identity(g.email) !== n14Identity(myEmail()) ||
        !n14Fields(j, snap, g.no) || !n14ReceiptOK(g, snap) || !n14CurrentSession() ||
        snap.session !== S.session || typeof g.no !== "string" || !g.no.trim() ||
        typeof g.token !== "string" || !g.token.trim())
      return o14L("訂單資料和選票內容無法核對。尚未送出付款，請重新確認。", "Could not verify this order. No payment sent. Check your tickets.");
    return "";
  }
  /* A bank window is only a destination. The order query decides the result.
     Never read or retain the bank URL outside this one pending screen. */
  function n14LeaveBank() {
    var screen = document.getElementById("p14-ov");
    if (!screen || !screen.hasAttribute("data-n14-bank")) return;
    clearTimeout(screen.__ready);
    if (screen.__exit) window.removeEventListener('pagehide', screen.__exit);
    p14Off();
    if (o14On()) o14Sync(true);
  }
  function n14BankWait(sum, left, next, stamp) {
    var no = stamp.no, evId = stamp.evId, when = stamp.t;
    var time = Number.isFinite(left) && left > 0 && left <= 900000 ? hm(new Date(when + left).toISOString()) : "";
    var caption = next ? o14L("請完成銀行驗證", "Verify with your bank") : o14L("前往綠界測試頁", "Opening test checkout");
    var until = time ? o14L("名額保留到 " + time + "。", "Held until " + time + " (Taipei).") : "";
    var wait = next ? o14L("正在開啟銀行驗證…", "Opening verification…") : o14L("正在開啟付款頁…", "Opening checkout…");
    var screen = p14Over({
      nav: o14L("付款中", "Payment"), ic: "lock", h: caption, sum: sum,
      p: [until, o14L("驗證後會自動查詢結果。請勿重複付款。", "We’ll check the result when you return. Please don’t pay twice.")].filter(Boolean),
      f: '<p class="w" role="status">' + wait + '</p>'
    });
    screen.setAttribute("data-n14-bank", "");
    screen.setAttribute("aria-label", caption);
    screen.tabIndex = -1;
    try { screen.focus({ preventScroll: true }); } catch (e) {}
    var same = function () {
      var lo = lastOrder(evId);
      return n14CurrentSession() && lo && lo.no === no && n14SameOrder(lo) && (n14Pending(evId) || {}).no === no;
    };
    var check = function () {
      if (!screen.isConnected) return;
      n14LeaveBank();
      if (!same()) return n14ReturnToWallet();
      awaitPurchase(evId, "meet", when);
    };
    var actions = function () {
      if (!screen.isConnected || document.hidden) return;
      var f = screen.querySelector("footer");
      if (!f) return;
      f.textContent = "";
      if (next && same() && (!time || Date.now() < when + left)) {
        var open = document.createElement("button");
        open.className = "go"; open.type = "button"; open.setAttribute("data-n14-bank-open", "");
        open.textContent = o14L("開啟銀行驗證", "Open verification");
        open.onclick = function () {
          if (!same() || time && Date.now() >= when + left) return check();
          open.disabled = true;
          screen.__ready = setTimeout(actions, 3000);
          location.href = next;
        };
        f.appendChild(open);
      }
      var button = document.createElement("button");
      button.type = "button"; button.className = f.childElementCount ? "go l" : "go";
      button.setAttribute("data-n14-bank-check", "");
      button.textContent = o14L("查詢付款結果", "Check payment");
      button.onclick = check;
      f.appendChild(button);
    };
    screen.__ready = setTimeout(actions, 2600);
    screen.__showActions = actions;
    if (next) {
      screen.__blocked = function () {
        if (!same() || screen.__left || !time || Date.now() >= when + left) return false;
        clearTimeout(screen.__ready);
        if (!screen.querySelector("[data-n14-bank-open]")) actions();
        // Switching back to the app is also a chance to check a completed challenge.
        // Keep the unexpired manual link if the bank has no decision yet.
        if (!screen.__looking) {
          screen.__looking = true;
          orderStatus(evId).then(function (o) {
            screen.__looking = false;
            if (screen.isConnected && same() && o && (o.paid || o.payFailed || o.cancelled || o.expired)) check();
          }, function () { screen.__looking = false; });
        }
        return true;
      };
      screen.__exit = function () { screen.__left = true; };
      window.addEventListener("pagehide", screen.__exit, { once: true });
    }
  }
  function n14AlertOnReset() {
    if (!(S.payBusy && o14On() || document.querySelector("#ecpg-sheet.ecpg-14,#p14-ov[data-n14-bank]") ||
        S.buy && S.buy.n14Releasing || n14Pending("meet-20270214"))) return false;
    toast(o14L("請先關閉刷卡視窗或查詢付款結果，再重新測試。", "Close the card form or check your payment before resetting."));
    return true;
  }
  function n14Handoff(stamp) {
    lsSet("tk:paying", JSON.stringify(stamp));
    var read;
    try { read = JSON.parse(lsGet("tk:paying") || "null"); } catch (e) {}
    return !!(read && read.no === stamp.no && read.evId === stamp.evId);
  }
  /* The hosted fallback is also test-only. Copy only plain, unique fields from
     the validated credit form into a new form constructed by this page. */
  function n14Aio(form, doc, snap) {
    if (!snap || S.session !== snap.session || doc.querySelectorAll("form").length !== 1 ||
        form.method !== "post" || form.target && form.target.toLowerCase() !== "_self") return null;
    var dest = n14BankUrl(form.getAttribute("action"));
    if (dest !== "https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5") return null;
    var fields = form.querySelectorAll("input,button,select,textarea,object,embed,iframe,script");
    var values = Object.create(null), seen = Object.create(null);
    var f = document.createElement("form");
    f.method = "post"; f.action = dest; f.hidden = true;
    for (var i = 0; i < fields.length; i++) {
      var field = fields[i], key = field.name;
      if (field.tagName !== "INPUT" || field.type !== "hidden" || field.disabled || !key ||
          seen[key.toLowerCase()] || field.hasAttribute("formaction") || field.hasAttribute("form")) return null;
      seen[key.toLowerCase()] = true;
      values[key] = field.value;
      var input = document.createElement("input");
      input.type = "hidden"; input.name = key; input.value = field.value;
      f.appendChild(input);
    }
    if (values.TotalAmount !== String(snap.amount) || !/^[A-Za-z0-9]{1,20}$/.test(values.MerchantTradeNo || "") ||
        values.ChoosePayment !== "Credit") return null;
    var ok = ["OrderResultURL", "ClientBackURL", "ReturnURL", "PaymentInfoURL", "ClientRedirectURL"].every(function (key) {
      if (!values[key]) return true;
      try {
        var url = new URL(values[key]);
        if (url.username || url.password || url.protocol !== "https:") return false;
        if (url.origin === C.api) return true;
        return key !== "ReturnURL" && key !== "PaymentInfoURL" && url.origin === "https://chance1228.com" &&
          url.pathname === "/test-open.html" && (!url.searchParams.has("tkbought") || is14(url.searchParams.get("tkbought")));
      } catch (e) { return false; }
    });
    return ok ? f : null;
  }
  function n14Hosted(f, b, ev, email, snap, bad, button) {
    var now = Date.now(), lo = lastOrder(b.evId);
    var stamp = { no: f.querySelector('[name="MerchantTradeNo"]').value, evId: b.evId, kind: b.kind, t: now };
    if (!lo || !n14SameOrder(lo) || lo.no !== stamp.no || n14Pending(b.evId) ||
        lo.amt !== snap.amount || !n14Handoff(stamp)) {
      S.payGone = false;
      return bad(o14L("無法暫存這筆訂單，尚未前往刷卡。", "Could not save the order. Checkout did not open."));
    }
    lsSet("tk:unseen", JSON.stringify({ no: stamp.no, email: email, evId: stamp.evId, t: now, bank: 1 }));
    if ((n14Pending(b.evId) || {}).no !== stamp.no) {
      S.payGone = false; lsSet("tk:paying", null);
      return bad(o14L("付款進度無法保存，尚未前往刷卡。", "Could not save progress. Checkout did not open."));
    }
    try {
      var prior = JSON.parse(sessionStorage.getItem("tk225:bf") || "null");
      if (prior && prior.e === stamp.evId) { prior.no = stamp.no; sessionStorage.setItem("tk225:bf", JSON.stringify(prior)); }
    } catch (e) {}
    n14BankWait(p14Order(b, ev, snap.amount, snap), 0, "", stamp);
    document.body.appendChild(f);
    pmGo(button, function () {
      try { HTMLFormElement.prototype.submit.call(f); }
      catch (e) { n14LeaveBank(); n14CheckSent(b.evId); }
    });
  }
  function ecpgLoad(server) {   // jQuery → 綠界 SDK（測試環境／正式各一支），只載一次
    if (ECPG.sdk) return ECPG.sdk;
    ECPG.source = server;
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
      /* P9：購買成功頁的付款明細卡（照 Figma E 的明細） */
      ".tk-sum-pd{margin:14px 0 0;padding:6px 18px;border:1px solid #424047;border-radius:18px;background:#1d1c21}",
      ".tk-sum-pd-r{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:46px;font-size:17px;color:#F3EEEA}",
      ".tk-sum-pd-r span{flex:none;color:#a8a3a1}",
      ".tk-sum-pd-r b{font-weight:600;text-align:right;word-break:break-all}",
      ".tk-sum-pd-r.s{min-height:36px;font-size:15px}",
      ".tk-sum-pd-r.st{border-top:1px solid #424047;margin-top:4px}",
      ".tk-sum-pd-r.st b{color:#7fd39a}",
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
      "#ECPayPayment .ecpay-pay-check>div:last-child .epc-txt{font-size:18px;color:#F3EEEA}"
    ].join("\n");
    document.head.appendChild(st);
  }
  /* P10（12/07，PR #28 回報「3D 驗證後面板卡住、X 關不掉」；跟 ecpay-paysheet 交付包同一個修法）：
     跳去銀行 3D 頁前以前把面板標成「已結束」（done），在銀行頁按返回時 Safari 把整頁原封不動拿回來（bfcache），
     面板還在、付款鈕還在轉圈，X 卻什麼都不做。現在跳轉前只記 leaving（關面板時不取消訂單），
     頁面被拿回來時直接把面板收掉；付款狀態照舊由 resumePaying 接手。 */
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return; p14Off();
    var sh = document.getElementById("ecpg-sheet"), m = document.querySelector(".ecpg-mask");
    if (sh) { sh.__closed = true; if (sh.__finish) sh.__finish(); sh.remove(); } if (m) m.remove();
  });
  function ecpgBanner(t) { try { if (window.skyBanner) { ecpgBannerOff(); S.ecpgB = window.skyBanner({ title: sxEN() && C14_EN[t] || sxTr(t), ms: String(t).length > 24 ? 8000 : 3600 }); return; } } catch (e) {} toast(t); }
  function ecpgBannerOff() { try { if (S.ecpgB) S.ecpgB.hide(); } catch (e) {} S.ecpgB = null; }   /* B638T：上一次「沒有付成功」的通知不留到購票成功頁 */
  function ecpgOpen(j, b, ev, pp, mc, email, cpb, gate, snap) {
    var g = j.ecpg, en = sxEN();
    if (cpb) { cpb.classList.remove("pm-busy", "pm-in", "pm-done", "pm-go"); cpb.removeAttribute("aria-busy"); if (cpb.__pm != null) cpb.innerHTML = cpb.__pm; cpb.disabled = false; }   // 結帳頁的付款鈕停止轉圈（面板接手）
    /* 跟原本跳綠界前做的一樣：後台已經改成付款保留 → 停掉選位倒數；記下這筆，3D 驗證回來時用 */
    S.pickLeft = null; S.pickPay = false; S.payGone = true; clearInterval(S.seatClockT); BOOT_QS = ""; try { coHoldSync(); } catch (eH) {}
    try { localStorage.setItem("tk:lastorder", JSON.stringify({ no: g.no, n14Prior: n14PriorRef(b.evId,email,g.no), n14Batch: snap && snap.beforeIds ? { no:g.no, e:b.evId, ids:snap.beforeIds, at:snap.at } : undefined, hold: seatHold(ev), seats: pp ? null : b.seats || null, seatNames: pp ? null : b.seatNames || null, ck: j.claim || "", email: email, evId: b.evId, kind: b.kind, tier: snap ? snap.tier : b.tier || "", tq: snap ? snap.qty : pp ? 1 : tQ(b, (ev.tiers || []).filter(function (x) { return x.key === b.tier; })[0]), pp: !!(!pp && !mc && b.pp), mc: mc || "", mq: mc ? mQ(ev.id, b) : 0, amt: snap ? snap.amount : g.amount, end: Date.now() + (g.holdLeft > 0 ? g.holdLeft : 0), t: Date.now() })); } catch (e) {}
    if (is14(b.evId)) {
      try {
        var bf = JSON.parse(sessionStorage.getItem("tk225:bf") || "null");
        if (bf && bf.e === b.evId) { bf.no = g.no; sessionStorage.setItem("tk225:bf", JSON.stringify(bf)); }
      } catch (e) {}
    }
    if (is14(b.evId) && (lastOrder(b.evId) || {}).no !== g.no) {
      msg("#tk-bmsg", o14L("瀏覽器無法暫存訂單。尚未送出付款，請允許網站儲存資料後再試。", "This browser could not save the order. Allow site storage and try again. No payment sent."));
      return;
    }
    ecpgCss();
    var old = document.getElementById("ecpg-sheet"); if (old) old.remove(); var om = document.querySelector(".ecpg-mask"); if (om) om.remove();
    var mask = document.createElement("div"); mask.className = "ecpg-mask";
    var sh = document.createElement("div"); sh.className = "ecpg-sheet"; sh.id = "ecpg-sheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true"); sh.setAttribute("aria-label", en ? "Payment" : "付款");
    var amt = Number(g.amount || 0).toLocaleString("en-US"), sn = !pp && b.seatNames && b.seatNames.length ? b.seatNames.join("、") : "";
    sh.innerHTML = '<div class="ecpg-grab"></div><div class="ecpg-hd"><div><b>' + (en ? "Pay" : "付款") + '</b></div><button type="button" class="ecpg-x" aria-label="' + (en ? "Close" : "關閉") + '">✕</button></div>' +
      '<div class="ecpg-sum"><b class="ecpg-it"></b><div class="ecpg-kv"><span class="ecpg-st"></span><span>NT$ ' + amt + '</span></div><div class="ecpg-kv tot"><span>' + (en ? "Total" : "應付金額") + '</span><strong>NT$ ' + amt + '</strong></div></div>' +
      '<div class="ecpg-rows"></div>' +
      '<div class="ecpg-card" aria-hidden="true"><div class="ecpg-ct"><span class="ecpg-bank"></span><span class="ecpg-brand"></span></div><div class="ecpg-num"></div><div class="ecpg-cb"><div><small>' + (en ? "Card holder" : "持卡人") + '</small><b class="ecpg-nm"></b></div><div style="text-align:right"><small>' + (en ? "Expires" : "有效期限") + '</small><b class="ecpg-ex"></b></div></div></div>' +
      '<div class="ecpg-box"><div ' + (is14(b.evId) ? 'data-n14-mount' : 'id="ECPayPayment"') + '></div><div class="ecpg-wait">' + (en ? "Loading card form…" : "正在準備刷卡欄位…") + '</div></div>' +
      '<button type="button" class="ecpg-pay" disabled>' + (en ? "Pay NT$ " : "付款 NT$ ") + Number(g.amount || 0).toLocaleString("en-US") + '</button>' +
      '<div class="ecpg-safe">' + (en ? "Card details go straight to ECPay for encryption. We never store your card number." : "卡號直接交給綠界加密，我們不會存你的卡號。") + '</div>';
    sh.querySelector(".ecpg-it").textContent = g.item || "";
    sh.querySelector(".ecpg-st").textContent = sn ? (en ? "Seat " : "座位 ") + sn : (en ? "Subtotal" : "小計");
    document.body.appendChild(mask); document.body.appendChild(sh); ovPush(); if (is14(b.evId)) { g.had = Number(j.had) || 0; p14Dress(sh, g, b, ev, function () { p14End("expired"); }, snap); }
    /* P10（12/07，跟 ecpay-paysheet 交付包同一個修法）：先強迫算一次起點（畫面外），再隔兩幀才加 .in。
       只隔一幀時頁面一忙，起點還沒算出來，面板會直接出現在原地、不是從下面滑上來。 */
    void sh.offsetHeight;
    requestAnimationFrame(function () { requestAnimationFrame(function () { mask.classList.add("in"); sh.classList.add("in"); }); });
    var payBtn = sh.querySelector(".ecpg-pay"), wait = sh.querySelector(".ecpg-wait"), done = false, leaving = false, sending = 0, cardBad = false;
    var cardTx = is14(b.evId) ? o14L("刷卡欄位打不開。名額還幫你留著，請按右上角 ✕，再按一次付款。", "The card form did not load. Your place is still held. Tap ✕ at the top right, then tap pay again.") : en ? "Card form failed to load. Close and try again." : "刷卡欄位載入失敗，請關掉再試一次。";

    var close = function (cancel) {
      if (done) return;
      if (cancel && (sh.__busy || leaving || Date.now() - sending < 45000)) { ecpgBanner("正在付款，請等一下，不要關掉。"); return; }
      done = true; p14QuitOff(); sh.__closed = true; if (sh.__finish) sh.__finish();
      mask.classList.remove("in"); sh.classList.remove("in"); ovTidy(); setTimeout(function () { mask.remove(); sh.remove(); }, 400);
      if (cancel && !leaving) {
        if (is14(b.evId)) { n14Release(b, g, email); return; }
        var lo0 = lsGet("tk:lastorder");
        if (!is14(b.evId) || (lastOrder() || {}).no === g.no) lsSet("tk:lastorder", null);
        /* B638T：後台說這筆其實已經付好了（銀行回得慢）→ 不當作取消，直接帶去看票 */
        api("/ticket/order/cancel", { no: g.no, email: email }).then(function (x) { if (x && x.error === "already_paid" && !lsGet("tk:lastorder")) { lsSet("tk:lastorder", lo0); awaitPurchase(b.evId, b.kind); } }).catch(function () {});
        if (S.layers.indexOf("checkout") >= 0) renderLayer("checkout");
      }
    };
    /* B638T（CÉON 12/25 檢查購票流程）：2/14 付款面板旁邊碰到不關；按 ✕ 或手機上一頁先問，按了「放掉」名額才放出去 */
    mask.addEventListener("click", function () { if (!is14(b.evId)) close(true); });
    sh.querySelector(".ecpg-x").addEventListener("click", function () {
      if (!is14(b.evId) || done || sh.__busy || leaving || Date.now() - sending < 45000) return close(true);
      if (cardBad) { close(false); S.p14Ok = g.no; if (S.layers.indexOf("checkout") >= 0) renderLayer("checkout"); return; }   // 刷卡欄位打不開：名額先留著
      p14Quit(snap ? snap.qty : tQ(b, (ev.tiers || []).filter(function (x) { return x.key === b.tier; })[0]), function () { close(true); });
    });
    var p14End = function (why) {   /* 這一筆不能再付：收掉面板，把原因說清楚 */
      if (done) return; close(false); if ((lastOrder() || {}).no === g.no) lsSet("tk:lastorder", null);
      if (S.layers.indexOf("checkout") >= 0) { renderLayer("checkout"); evReload(); } else { closeAll(); tierSheet(b.evId); }
      p14Miss(p14Order(b, ev, g.amount, snap), why, true);
    };
    if (is14(b.evId)) {
      /* Only one live panel can collect a token. Discard callbacks after a close,
         a timeout, a newer attempt, a changed account or another tab replacing the order. */
      var busy = false, verified = false, attempt = 0, timer, owner = S.session;
      if (gate) gate.track(sh);
      var current = function () { return !done && sh.isConnected && document.getElementById("ecpg-sheet") === sh; };
      var matches = function () {
        var local = lastOrder(b.evId);
        return current() && gate && gate.valid() && n14CurrentSession() && S.buy === b && owner === S.session && S.layers[S.layers.length - 1] === "checkout" &&
          local && local.no === g.no && local.tier === snap.tier && local.tq === snap.qty && local.amt === snap.amount && local.email === email && myEmail() === email;
      };
      var xBtn = sh.querySelector(".ecpg-x");
      var mount = sh.querySelector("[data-n14-mount]");
      sh.__finish = function () {
        attempt++; clearTimeout(timer); mount.removeAttribute("id");
        if (sh.__seal) sh.__seal.destroy();
        if (gate) gate.finish();
      };
      var lockPanel = function (locked) {
        busy = locked; sh.__busy = locked; xBtn.disabled = locked;
        if (locked) sh.setAttribute("aria-busy", "true"); else sh.removeAttribute("aria-busy");
      };
      var warning = document.createElement("p");
      warning.className = "n14-card-issue"; warning.setAttribute("role", "alert"); warning.hidden = true;
      var holdLine = sh.querySelector(".p14-hold");
      holdLine.parentNode.insertBefore(warning, holdLine);
      var message = function (tx) {
        warning.textContent = tx || ""; warning.hidden = !tx;
        if (tx) {
          try { warning.scrollIntoView({ block: "center" }); } catch (e) {}
        }
      };
      var sdkError = function () {
        if (!current() || verified || cardBad) return;
        clearTimeout(timer); cardBad = true; wait.textContent = cardTx; payBtn.disabled = true;
      };
      wait.setAttribute("role", "status");
      timer = setTimeout(function () {
        if (!current() || cardBad || verified) return;
        cardTx = o14L("刷卡欄位沒有回應。尚未付款，請重新載入再查看訂單。", "The form did not respond. No payment sent. Reload to check your order.");
        sdkError();
        var reload = document.createElement("button");
        reload.type = "button"; reload.className = "n14-card-reload";
        reload.textContent = o14L("重新載入", "Reload");
        reload.addEventListener("click", function () { if (cardBad && current() && !busy) location.reload(); });
        wait.appendChild(reload);
      }, 15000);
      // A slow provider may resolve its target by ID in the final callback.
      // Detach the old ID on close. Never hand it to another order until the draw completes.
      var draw = function () {
        if (!current() || cardBad) return;
        if (ECPG.n14Drawing) { ECPG.n14Drawing.then(draw); return; }
        var release, started = false, finished = false;
        ECPG.n14Drawing = new Promise(function (resolve) { release = resolve; });
        mount.id = "ECPayPayment";
        var finishDraw = function (err) {
          if (finished) return;
          finished = true; ECPG.n14Drawing = null; release();
          if (!current() || cardBad) return;
          if (err) return sdkError();
          clearTimeout(timer);
          try { ecpgEase(sh); ecpgDress(sh, en); } catch (e) { return sdkError(); }
          verified = true; wait.remove();
          var enable = function () {
            if (!current() || busy || cardBad) return;
            var ms = n14CardAfter - performance.now();
            if (ms > 0) { timer = setTimeout(enable, Math.ceil(ms)); return; }
            payBtn.disabled = false;
          };
          enable();
        };
        var drawOnce = function (err) {
          if (started || finished) return;
          started = true;
          if (err || !current() || cardBad) return finishDraw(true);
          ECPG.init = g.server;
          try {
            window.ECPay.createPayment(g.token, en ? window.ECPay.Language.enUS : window.ECPay.Language.zhTW, finishDraw, "V2");
          } catch (e) { finishDraw(true); }
        };
        try {
          if (ECPG.init === g.server) drawOnce();
          else window.ECPay.initialize(g.server, 1, drawOnce);
        } catch (e) { finishDraw(true); }
      };
      ecpgLoad(g.server).then(draw).catch(sdkError);

      var checkStatus = function () {
        if (!current()) return;
        var sentAt = sending; sending = 0;
        close(false);
        p14Sure(b.evId, b.kind, sentAt);
      };
      // Some embedded browsers always report offline even after a successful
      // checkout fetch. Trust a disconnect event or a change since that response.
      var startedOnline = navigator.onLine === true;
      var noConnection = function (epoch) {
        if (!n14LinkLost && !(startedOnline && navigator.onLine === false) && epoch === n14LinkEpoch) return "";
        return o14L("網路中斷，這次付款尚未送出。請確認連線後再按付款。",
          "Connection lost before submission. Reconnect, then press Pay. Nothing was sent this time.");
      };
      var rejectToken = function (tx) {
        clearTimeout(timer); attempt++;
        if (!current()) return;
        lockPanel(false); pmFail(payBtn); sh.__holdTick(); message(tx);
      };
      var onResult = function (r) {
        if (!current()) return;
        if (!matches()) { close(false); return p14Miss(p14Order(b, ev, g.amount, snap), "replaced"); }
        if (!n14Fields(r, snap, g.no) || r.paid != null && typeof r.paid !== "boolean" || n14UnclearPayment(r) ||
            r.ok === false && (r.ticket === "issued" || r.ticketIds && r.ticketIds.length || n14UnclearPayment(r.order)) ||
            r.ok === false && (r.paid || r.threeD) || r.ok === true && (r.error || r.payFailed) ||
            r.email != null && n14Identity(r.email) !== n14Identity(email) ||
            r.order != null && (!n14Fields(r.order, snap, g.no) || r.order.paid !== r.paid)) return checkStatus();
        if (r.ok === false && /^(expired|soldout|dup|replaced)$/.test(r.error || "")) {
          n14ClearSent(g.no);
          sending = 0; p14End(r.error); return;
        }
        if (r.ok === false && r.error === "recheck_previous") {
          var sent = n14Pending(b.evId);
          if (!sent || sent.confirmed || sent.bank || sent.no !== g.no || sent.t !== sending) return checkStatus();
          // There is no reusable card form. Keep prev + unseen; only the server
          // can issue a new order. Do not call payNow() or reuse this pay token.
          n14Reopen(g.no);
          var check = unGet(email);
          if (!check || check.no !== g.no || !check.retry || check.confirmed) return checkStatus();
          S.p14Ok = null; sending = 0;
          close(false);
          b.n14Previous = g.no;
          o14Sync(true); return;
        }
        if (r.ok === false && r.error === "unavailable") {   // 名額沒鎖到，還沒送去銀行
          n14Reopen(g.no); sending = 0;
          return rejectToken(r.message || o14L("剛剛沒有鎖到名額，還沒有扣款。請再按一次付款。", "We could not hold your ticket. You were not charged. Please press Pay again."));
        }
        if (r.ok === false && !r.error) {   // 銀行沒收這張卡，後台確定沒扣款：名額留著，馬上給新的刷卡欄位，原因寫在上面
          n14Reopen(g.no); sending = 0;
          var why = String(r.message || "").match(/^(.+?)[。\s]*可以換一張卡再試[。\s]*$/);   // 只有銀行說的才寫「銀行回覆：」
          S.p14Note = Date.now(); S.p14Why = !en && why ? why[1] : "";
          close(false); o14Sync(true);
          var again = $('[data-act="co-pay"]'); if (again) pmBusy(again);
          payNow(); return;
        }
        if (r.ok === true && r.threeD && !r.paid) {
          var next = n14BankUrl(r.threeD);
          var remaining = r.holdLeft === undefined ? sh.__holdEnd - Date.now() : n14Count(r.holdLeft);
          if (!next || !(remaining > 0) || remaining > 900000) return checkStatus();
          var stamp = { no: g.no, kind: b.kind, evId: b.evId, t: Date.now() };
          if (!n14Handoff(stamp)) return checkStatus();
          lsSet("tk:unseen", JSON.stringify(Object.assign({}, n14Pending(b.evId), { bank: 1 })));
          leaving = true; close(false);
          n14BankWait(p14Order(b, ev, g.amount, snap), remaining, next, stamp);
          location.href = next;
          return;
        }
        if (r.ok === true && r.paid === true && !r.threeD) {
          close(false); closeSheet();
          awaitPurchase(b.evId, b.kind, sending); return;
        }
        /* An incomplete response and a decline both require an authoritative
           order check. Do not implicitly create another order on either path. */
        checkStatus();
      };
      payBtn.addEventListener("click", function () {
        if (!verified || busy || payBtn.disabled || !current() || document.getElementById("p14-q")) return;
        if (!matches()) { close(false); return p14Miss(p14Order(b, ev, g.amount, snap), "replaced"); }
        if (Date.now() >= sh.__payEnd) return p14End("expired");
        var renewing = payBtn.classList.contains("n14-renew");
        if (Date.now() >= sh.__holdEnd && !renewing) { sh.__holdTick(); return; }
        if (n14Pending(b.evId)) { close(false); return n14CheckSent(b.evId); }
        var epoch = n14LinkEpoch, offlineNote = noConnection(epoch);
        if (offlineNote) return message(offlineNote);
        message(""); lockPanel(true); pmBusy(payBtn); sh.__holdTick();
        var id = ++attempt;
        var receive = function (info, err) {
          if (!current() || id !== attempt) return;
          ++attempt; clearTimeout(timer);
          if (err || !info || typeof info.PayToken !== "string" || !info.PayToken)
            return rejectToken(o14L("請確認卡號、有效期限和安全碼。", "Check the card number, expiry and security code."));
          if (!matches()) { close(false); return p14Miss(p14Order(b, ev, g.amount, snap), "replaced"); }
          if (Date.now() >= sh.__payEnd) return p14End("expired");
          if (!renewing && Date.now() >= sh.__holdEnd) {
            return rejectToken(o14L("保留時間已到。請確認是否要重新查詢名額並付款。", "Your hold ended. Confirm you want to recheck and pay."));
          }
          if (n14Pending(b.evId)) { close(false); return n14CheckSent(b.evId); }
          var interruption = noConnection(epoch);
          if (interruption) return rejectToken(interruption);
          sending = Date.now();
          try { sessionStorage.setItem("tk:sent", g.no); } catch (e) {}
          lsSet("tk:unseen", JSON.stringify({ no: g.no, email: email, evId: b.evId, t: sending }));
          if ((n14Pending(b.evId) || {}).no !== g.no) {
            sending = 0;
            return rejectToken(o14L("無法保存付款進度，尚未送出。請確認瀏覽器儲存空間。", "No payment sent. Check browser storage and try again."));
          }
          lsSet("tk:ecpgE", JSON.stringify({ evId: b.evId, no: g.no, amt: g.amount, m: o14L("信用卡", "Credit card"), t: sending }));
          n14Request("/ecpg/pay", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" },
            body: JSON.stringify({ no: g.no, payToken: info.PayToken, email: email, lang: en ? "en" : "zh" }) }, 24000, /^(402|404|409|503)$/)
            .then(JSON.parse).then(onResult).catch(checkStatus);
        };
        var slow = function () {
          if (id === attempt) rejectToken(o14L("刷卡欄位沒有回應。尚未送出付款，請再確認一次。", "The form did not respond. No payment was sent. Please check again."));
        };
        timer = setTimeout(slow, 12000);
        try { window.ECPay.getPayToken(receive); } catch (e) { slow(); }
      });
      try { xBtn.focus({ preventScroll: true }); } catch (e) {}
      return;
    }
    ecpgLoad(g.server).then(function () {
      var draw = function () {
        window.ECPay.createPayment(g.token, en ? window.ECPay.Language.enUS : window.ECPay.Language.zhTW, function (err2) {
          if (err2) { cardBad = true; wait.textContent = cardTx; return; }
          cardBad = false; wait.remove(); payBtn.disabled = false; ecpgEase(sh); ecpgDress(sh, en);
        }, "V2");
      };
      if (ECPG.init === g.server) { draw(); return; }   // P5：綠界 SDK 同一頁只能初始化一次，第二次打開面板直接畫欄位（不然會「載入失敗」）
      window.ECPay.initialize(g.server, 1, function (err) {
        if (err) { cardBad = true; wait.textContent = cardTx; return; }
        ECPG.init = g.server; draw();
      });
    }).catch(function () { cardBad = true; wait.textContent = cardTx; });
    payBtn.addEventListener("click", function () {
      if (payBtn.disabled) return; pmBusy(payBtn);
      var eM = (function () {   // P8：E 頁的「付款方式」（新卡＝卡別＋末四碼；記住的卡＝選中那一列）
        if (sh.classList.contains("ecpg-new")) { var cn = sh.querySelector('#ECPayPayment input[name="CardNo"]'), d = String(cn && cn.value || "").replace(/\D/g, ""); return (ecpgBrand(d) || String((sh.querySelector(".ecpg-bank") || {}).textContent || "") || (en ? "Card" : "信用卡")) + (d.length >= 4 ? " •••• " + d.slice(-4) : ""); }
        var ro = sh.querySelector(".ecpg-row.on b"); return ro ? ro.textContent : (en ? "Card" : "信用卡");
      })();
      var eSave = function () { try { localStorage.setItem("tk:ecpgE", JSON.stringify({ evId: b.evId, no: g.no, seat: sn, amt: g.amount, m: eM, t: Date.now() })); } catch (e) {} };
      window.ECPay.getPayToken(function (info, err) {
        if (err || !info || !info.PayToken) { pmFail(payBtn); ecpgBanner(err && (err.message || err) || (en ? "Please check the card details." : "請確認卡號、有效期限和安全碼。")); return; }
        if (done) return; sending = Date.now(); try { sessionStorage.setItem("tk:sent", g.no); } catch (e) {} if (is14(b.evId)) lsSet("tk:unseen", JSON.stringify({ no: g.no, email: email, evId: b.evId, t: sending }));
        fetch(C.api + "/ecpg/pay", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ no: g.no, payToken: info.PayToken, email: email, lang: en ? "en" : "zh" }) })
          .then(function (r) { return r.json(); })
          .then(function (r) {
            var sentAt = sending; sending = 0;
            if (r && !r.ok && is14(b.evId) && /^(expired|soldout|dup|replaced)$/.test(r.error || "")) return p14End(r.error);
            if (r && !r.ok && is14(b.evId) && r.error === "unknown") { eSave(); close(false); p14Sure(b.evId, b.kind, sentAt); return; }   // 銀行還沒回：先查結果，不叫他再付
            if (r && r.ok && r.threeD) { eSave(); try { localStorage.setItem("tk:paying", JSON.stringify({ evId: b.evId, kind: b.kind, t: Date.now() })); } catch (e) {} leaving = true; if (is14(b.evId)) p14Lock(p14Order(b, ev, g.amount), r.holdLeft, r.threeD); pmGo(payBtn, function () { location.href = r.threeD; }); return; }
            if (r && r.ok && r.paid) { eSave(); pmDone(payBtn, function () { close(false); closeSheet(); awaitPurchase(b.evId, b.kind); }); return; }
            if (r && !r.ok && is14(b.evId) && !r.error && S.buy === b && S.layers.indexOf("checkout") >= 0) { S.p14Note = Date.now(); S.p14Why = en ? "" : String(r.message || "").replace(/[。\s]*可以換一張卡再試[。\s]*$/, "").replace(/[。\s]+$/, ""); close(false); pmBusy($('[data-act="co-pay"]')); payNow(); return; }
            pmFail(payBtn); ecpgBanner(r && r.message || (en ? "Payment failed. Try another card." : "付款沒有成功，可以換一張卡再試。"));
          }).catch(function () { var sentAt = sending; sending = 0; if (is14(b.evId)) { eSave(); close(false); p14Sure(b.evId, b.kind, sentAt); return; } pmFail(payBtn); ecpgBanner(en ? "Network problem. Please try again." : "網路不穩，請再按一次付款。"); });
      });
    });
  }
  function payNow() {
    var b = S.buy; if (!b) return;
    var test14 = is14(b.evId) && b.kind === "meet";
    if (test14 && n14Pending(b.evId)) return n14CheckSent(b.evId);
    if (test14 && (S.payBusy || document.querySelector("#ecpg-sheet.in"))) return;
    /* B563T：等後台回付款表單的這幾秒，人如果離開了結帳頁、打開座位圖、換了座位，或又按了一次付款，這一筆就不送去綠界
       （以前照樣跳去付舊的那幾個位子，手機裡記的卻是新位子）。S.payBusy＝這一筆還在等後台 */
    var att = S.payAtt = (S.payAtt || 0) + 1, seats0 = seatsOf(b).join(","), top0 = S.layers[S.layers.length - 1] || "";
    var flightEnd = function () { if (S.payBusy === att) S.payBusy = 0; };
    var liveNow = function () { return S.buy === b && (S.layers[S.layers.length - 1] || "") === top0 && !S.seatUI && !S.seatOpening && seatsOf(b).join(",") === seats0; };
    var staleOut = function (form) {   // 還在結帳流程裡（座位圖開著、換了座位）：後台那筆保留先留著保護座位，下次按付款會換掉；人已經離開：馬上把保留放掉
      var gone = S.buy !== b || S.layers.indexOf("checkout") < 0;
      if (form && gone) { try { var tn0 = (form.querySelector('[name="MerchantTradeNo"]') || {}).value || ""; if (tn0) api("/ticket/order/cancel", { no: tn0, email: email }).catch(function () {}); } catch (e) {} }
      if (!gone) { renderLayer("checkout"); if (!S.seatUI && !S.seatOpening) seatSync(b.evId); }
    };
    var ev = buyEvent(b.evId), pp = b.kind === "pp", mc = pp ? "" : mCodeFor(ev, b), key = pp ? ev.ppKey : (b.tier ? (ev.id + "-" + b.tier + (mc ? "-x-" + mc + (mQ(ev.id, b) > 1 ? "-q" + mQ(ev.id, b) : "") : (b.tier === "ga" && b.pp && coPPAvail(ev, { key: "ga" }) ? "-pp" : ""))) : ev.productKey);
    var cpb = $('[data-act="co-pay"]'), bad = function (m) {   // B385T：失敗時按鈕彈回、可以再按（原本會一直停在灰色）
      var notice = $("#tk-bmsg"), checkout = notice && notice.closest('.tk-layer[data-layer="checkout"]');
      if (notice) notice.setAttribute("role", "alert");   // 先標成提示再寫字，旁白第一次就會念
      msg("#tk-bmsg", m); pmFail(cpb); if (o14On()) { o14Bad(m); return; }
      if (checkout && cpb && cpb.isConnected && S.buy === b) { try { notice.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} }   // B400T（Codex 驗收）：從頁頂按付款失敗時，原因在頁底看不到、像按鈕沒反應 → 捲到原因
    };
    var email = (!S.session && b.email) ? b.email : myEmail(); if (!email) return bad("請先確認 email");
    var snap = test14 ? n14OfferSnapshot(ev, b) : null;
    if (test14 && !snap) { bad(o14L("請重新確認票種、張數與購票須知。", "Please review the ticket, quantity and rules.")); return; }
    try { sessionStorage.setItem("tk225:bf", JSON.stringify({ e: b.evId, n: ticketsFor(b.evId).length, ids: test14 && S.lastFetch && !S.stale ? ticketsFor(b.evId).map(function (t) { return t.id; }) : undefined, at: Date.now() })); } catch (e) {}   // B225T：記下付款前張數
    if (C.demo) {   // demo：不跳綠界，模擬付款成功後走跟真實一樣的「輪詢→成功」流程
      closeSheet();
      if (pp) DEMO.buyPP(email, b.evId); else { DEMO.buyTicket(email, b.evId, b.tier); if (mc) demoBuyMerch(email, b.evId, mc, "pickup"); else if (b.pp && b.tier === "ga") DEMO.buyPP(email, b.evId); }
      S.demoLo = pp ? null : { no: mc ? "DEMO" + DMO.length : "", mc: mc || "", mq: mc ? 1 : 0, pp: !!(!mc && b.pp), amt: (function () { try { var T1 = (ev.tiers || []).filter(function (x) { return x.key === b.tier; })[0]; return T1 ? Number(T1.price) + (mc ? mAddPrice(ev, Object.assign({}, b, { mq: 1 })) : 0) : 0; } catch (e) { return 0; } })() };
      var be = b.evId, bk = b.kind;
      pmDone(cpb, function () { setTimeout(function () { awaitPurchase(be, bk); }, 100); });
      return;
    }
    var back = (location.pathname || "/").replace(/^\//, "").slice(0, 40);   // 回到目前這頁（不帶個資）
    S.payBusy = att;   /* B563T */
    if (test14) clearTimeout(ovT);
    var un = !pp && is14(b.evId) ? unGet(email) : null;   /* B638T：上一筆按過「確認付款」、還沒看到結果 → 請後台先查那一筆，已經付好就帶去看票，不會付兩次 */
    if (test14 && un && un.evId !== b.evId) un = null;
    var gate = test14 ? n14SingleCheckout() : null;
    var request = { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ productKey: key, pickToken: pp ? undefined : PICK_TOK, session: pp ? undefined : S.session || undefined, seats: pp ? undefined : b.seats, qty: pp ? 1 : tQ(b, (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0]), email: email, back: back, name: (!pp && b.nick) ? b.nick : "", phone: (!pp && b.phone) ? b.phone : "" , lang: sxEN() ? "en" : "", inv: pp ? undefined : (S.inv || invGetSaved()), embed: pp ? undefined : 1, agree: !pp && is14(b.evId) && b.tOk ? { v: R14.v, lang: sxEN() ? "en" : "zh" } : undefined, prev: un ? un.no : test14 ? n14OwnPrevious(b.evId, email) : (function () { try { return sessionStorage.getItem("tk:sent") || !pp && is14(b.evId) && (lastOrder(b.evId) || {}).no || undefined; } catch (e) { return undefined; } })(), unseen: un ? 1 : undefined, origin: location.origin }) };
    (test14 ? n14LoadOrder(request, gate, function () { return S.payAtt === att && liveNow() && !n14Pending(b.evId) && n14CurrentSession(); }) : fetch(C.api + "/ecpay/create", request).then(function (r) { return r.text(); }))
      .then(function (html) {
        flightEnd(); if (S.payAtt !== att) return;   /* B563T：之後又按了一次付款 → 交給新的那一次 */
        if (test14 && (!gate.valid() || n14Pending(b.evId))) {
          if (n14Pending(b.evId) && liveNow()) return n14CheckSent(b.evId);
          if (liveNow()) bad(n14Occupied());
          return;
        }
        var doc;
        if (test14) {
          var tpl = document.createElement("template");
          tpl.innerHTML = html; doc = tpl.content;
        } else doc = new DOMParser().parseFromString(html, "text/html");
        var form = doc.querySelector("form"), stale = !liveNow();
        if (!form) { try { var j = JSON.parse(html); if (j && j.ok && j.ecpg) { if (stale) { staleOut({ querySelector: function () { return { value: j.ecpg.no }; } }); return; }
          if (test14) {
            var why = n14StageError(j, snap);
            if (why) { bad(why); return; }
            if (un && j.ecpg.no === un.no) {
              bad(o14L("尚未確認上一筆，請先到我的票查看。", "The previous order is not resolved. Check My tickets first.")); return;
            }
            b.n14Previous = "";
            j.ecpg.amount = snap.amount;
            if (Number.isFinite(Number(j.ecpg.holdLeft))) j.ecpg.holdLeft = Number(j.ecpg.holdLeft);
          }
          ecpgOpen(j, b, ev, pp, mc, email, cpb, gate, snap); return; }   /* P1 */ if (stale && !(j && j.error === "prev_paid")) { staleOut(null); return; }   /* B563T */ if (j && j.error === "need_login" && is14(b.evId)) { bad(j.message); S.session = null; lsSet(K.sess, null); seatLogin(function () { closeSheet(); if (S.layers.indexOf("checkout") >= 0) renderLayer("checkout"); }); return; } if (j && j.error === "need_login") { bad(j.message); seatRelogin(); return; } if (j && j.error === "pick_expired") { bad(j.message); seatExpired(); return; } if (j && j.error === "prev_paid") { prevPaidTicket(b, j, email); return; }   /* B518T */
            var block = test14 && j && j.ok === false && j.error;
            if (block && (block === "reservation_refused" || j.refusedTier && j.refusedTier !== snap.tier ||
                /^(soldout|held|stock|limit|not_on_sale|event_ended)$/.test(block) && b.tier !== snap.tier)) {
              bad(un ? o14L("暫時無法確認上一筆，請先查看「我的票」。","Check My tickets before trying again.") :
                o14L("這次未能保留票券，請重新確認票況與購票資料。","Tickets could not be held. Review availability and your details."));
              evReload(); return;
            }
            if (test14 && j && /^(soldout|held|stock|limit|not_on_sale|event_ended)$/.test(j.error)) {
            bad(n14Refusal(j, b)); return;
          } if (j && j.message) { bad(String(j.message).replace("你選的座位剛被別人選走了，請重新選位。", "這個位置剛被選走了，再挑一個喜歡的位置吧。")); return; } } catch (e) {} throw 0; }
        if (stale) { staleOut(form); return; }   /* B563T：不送出、不記 tk:paying／tk:lastorder */
        var f;
        if (test14) {
          f = n14Aio(form, doc, snap);
          if (f && un && (f.querySelector('[name="MerchantTradeNo"]') || {}).value === un.no) f = null;
          if (!f) { bad(o14L("已停止付款。無法核對測試付款頁或金額。", "Stopped. Could not verify the test payment page or amount.")); return; }
        } else { testPaymentForm(form); f = document.importNode(form, true); f.style.display = "none"; }
        S.pickLeft = null; S.pickPay = false; S.payGone = true; clearInterval(S.seatClockT); BOOT_QS = ""; try { coHoldSync(); } catch (eH) {}   /* B473T：後台已經改成「付款保留」，舊的 10 分鐘倒數要停掉。不停的話，這一頁如果沒被關掉（主畫面 App、Safari 往回），回來時舊倒數歸零會跳「時間到，座位已放掉」，連已經付款的人都會看到。BOOT_QS 清掉：這一頁之前是從綠界回來開的，再去付一次、按 ✕ 回來時才會再問一次付款結果 */
        if (!test14) try { localStorage.setItem("tk:paying", JSON.stringify({ evId: b.evId, kind: b.kind, t: Date.now() })); } catch (e) {}
        try { var tno = (f.querySelector('[name="MerchantTradeNo"]') || {}).value || ""; if (tno) localStorage.setItem("tk:lastorder", JSON.stringify({ no: tno, n14Prior: n14PriorRef(b.evId,email,tno), n14Batch: snap && snap.beforeIds ? { no:tno, e:b.evId, ids:snap.beforeIds, at:snap.at } : undefined, hold: seatHold(ev), seats: pp ? null : b.seats || null, seatNames: pp ? null : b.seatNames || null, ck: form.getAttribute("data-claim") || "", email: email, evId: b.evId, kind: b.kind, tier: snap ? snap.tier : b.tier || "", tq: snap ? snap.qty : pp ? 1 : tQ(b, (ev.tiers || []).filter(function (x) { return x.key === b.tier; })[0]), pp: !!(!pp && !mc && b.pp), mc: mc || "", mq: mc ? mQ(ev.id, b) : 0, amt: snap ? snap.amount : (function () { try { var T0 = (ev.tiers || []).filter(function (x) { return x.key === b.tier; })[0]; return T0 ? coTotal(ev, T0, b) : 0; } catch (e) { return 0; } })(), t: Date.now() })); } catch (e) {}   /* B357T：訂單編號＋下單 email，回來時查付款狀態用 */   /* B354T：記下「正在付款」，從綠界回來時（主畫面 App 的綠界頁是另一層）用 */
        if (test14) return n14Hosted(f, b, ev, email, snap, bad, cpb);
        document.body.appendChild(f); pmGo(cpb, function () { f.submit(); });
      }).catch(function (err) { flightEnd(); if (S.payAtt !== att || test14 && !liveNow()) return; if (test14 && err && err.message === "another_tab") { bad(n14Occupied()); return; }
        if (test14 && !un && err && /^create_(busy|gateway)$/.test(err.message)) {
          bad(err.message === "create_busy"
            ? o14L("後台忙碌中，這次尚未送出刷卡。請稍後再按「保留並填卡」。", "The payment service is busy. No card details were sent this time. Try again shortly.")
            : o14L("暫時無法開啟付款頁。這次尚未送出刷卡，請稍後再試。", "Checkout is temporarily unavailable. No card details were sent this time. Try again shortly."));
          return;
        }
        bad(o14On() && un ? o14L("暫時無法確認上一筆付款。請檢查連線，重試時會先查單。", "Could not confirm the last payment. Check your connection. Retrying checks the previous order first.") : o14On() ? o14L("無法開啟付款頁。請檢查連線後再試。", "Could not open checkout. Check your connection and try again.") : "付款頁開不起來，請稍後再試"); }).finally(function () { if (gate) gate.settle(); });
  }
  /* B518T（付款檢查 11/12，D2 的前端）：後台 m70 建立付款前先問綠界，上一筆其實已經付成功就回 prev_paid（不建第二筆）。
     這不是失敗：說一句「不用再付一次」，把訂單編號記成那一筆，走跟「回來查到已付款」同一條成功的路 */
  var PREV_PAID_TX = "你剛剛那筆已經付款成功，不用再付一次。";
  /* B638T：付款到一半把 App 關掉（或手機沒電）→ 重開時先問後台，付好了就主動告訴他；看過票之前每次打開都會說一次 */
  function unBack() {
    var u = myEmail() && unGet(myEmail()), top = S.layers[S.layers.length - 1]; if (!u || C.demo || !S.session || S.paying || !is14(u.evId) || !window.skyBanner || /^(done|bought|checkout)$/.test(top || "")) return;
    var marker = n14Pending(u.evId), pin = lastOrder(u.evId);
    if (marker && marker.no === u.no && pin && n14SameOrder(pin) && !top && !document.hidden) {
      var banner = window.skyBanner({ id:"tkback", icon:"info", ms:0,
        title:u.confirmed ? o14L("已收到付款", "Payment received") : o14L("上筆付款確認中", "Payment being checked"),
        body:o14L("查看進度，請勿重複付款", "Check status. Do not pay again."),
        onTap:function (notice) {
          notice.hide();
          if ((n14Pending(u.evId) || {}).no === u.no && n14SameOrder(pin)) n14CheckSent(u.evId);
        }
      });
      if (banner && banner.el) {
        banner.el.setAttribute("role","button"); banner.el.tabIndex = 0;
        banner.el.onkeydown = function (e) { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); banner.el.click(); } };
      }
    }
    apiT("/ticket/order", { no: u.no, email: u.email }, 7000).then(function (j) {
      var o = j && j.ok === true && !j.error && n14OrderReply(j.order, lastOrder(u.evId)), en = sxEN(), t = S.layers[S.layers.length - 1]; if (!o || !o.paid || (lastOrder(u.evId) || {}).no !== u.no || (unGet() || {}).no !== u.no || t) return;
      if (is14(u.evId)) n14Paid(u.no);
      var bad = o.ticket === "failed" || o.dup || o.late, ok = !bad && o.ticket === "issued";
      if (banner && banner.el && banner.el.isConnected) {
        banner.set(bad ? o14L("上筆付款有新消息","Payment update") : o14L("已收到付款","Payment received"),
          o14L("查看結果","Check status"),false); return;
      }
      window.skyBanner({ id: "tkback", icon: ok ? "ok" : "info", ms: 0,
        title: bad ? (en ? "About your last payment" : "剛剛那筆付款有結果了") : ok ? (en ? "Your tickets are ready" : "你的票買好了") : (en ? "Payment received" : "付款成功，票準備中"),
        body: bad ? (en ? "Tap for details" : "點一下看說明") : ok ? (en ? "Tap to see them" : "點一下看票") : (en ? "Tap to check" : "點一下看進度"),
        onTap: function (n) { n.hide(); var nb = $(C.merchNavSel), host = $(C.mount); if (nb && host && !host.classList.contains("active")) nb.click(); setTimeout(function () { if ((n14Pending(u.evId) || {}).no === u.no) prevPaidTicket({ evId: u.evId, kind: "ticket" }, { no: u.no }, u.email, true); }, 80); } });
    }).catch(function () {});
  }
  function prevPaidTicket(b, j, email, quiet) {
    S.backTok = null; S.coNote = ""; S.paying = null; S.done = null; try { sessionStorage.removeItem("tk225:bf"); } catch (e) {}   /* B638T（票務線查到）：票早就出好了，付款前張數已經把它算進去，會一直等「再多一張」等到 3 分鐘 → 不用張數判斷，照後台說的 */
    try { var l = JSON.parse(localStorage.getItem("tk:lastorder") || "null");
      if (j.no && (!l || l.no !== j.no || l.evId !== b.evId || n14Identity(l.email) !== n14Identity(email))) {
        // The paid order may originate on a different phone with a different selection.
        // Only the order lookup can supply its tier, quantity and amount.
        l = { evId: b.evId, kind: b.kind, no: String(j.no), email: email, t: Date.now() };
        localStorage.setItem("tk:lastorder", JSON.stringify(l));
      } } catch (e) {}
    if (!quiet) { toast(sxTr(j.message || PREV_PAID_TX)); hap(20); }
    if (S.layers.indexOf("checkout") >= 0) renderLayer("checkout");   // 付款鈕不留在轉圈
    awaitPurchase(b.evId, b.kind);
  }
  /* 付款回來（?tkbought / ?tkphoto）或 demo 付完：輪詢票夾直到票進來，再跳成功畫面 */
  /* B357T：付款回來時查這筆訂單的狀態（測試 Worker M3.3 的 /ticket/order：要訂單編號＋下單 email，只回付款／出票／寄信狀態）。
     後台沒有這支（例如正式 M1）或查不到時回 null，畫面維持「確認中」，不猜。 */
  /* The wallet can change because of a transfer, another tab or a different show.
     An increase in ticket count alone is not evidence for this order. */
  function n14OwnPrevious(evId, email) {
    var lo = lastOrder(evId);
    return lo && lo.evId === evId && n14Identity(lo.email) === n14Identity(email) ? lo.no : undefined;
  }
  function n14Buyer(lo) {
    return !!(lo && typeof lo.no === "string" && lo.no.trim() && is14(lo.evId) && n14Identity(lo.email) &&
      (!S.session || n14CurrentSession() && String(lo.email).trim().toLowerCase() === String(myEmail()).trim().toLowerCase()));
  }
  function n14SameOrder(lo) {
    var now = lastOrder(lo && lo.evId);
    return !!(n14Buyer(lo) && now && now.no === lo.no && now.email === lo.email);
  }
  // Store only the adjacent trade reference, never the previous user's
  // credentials or ticket data. Older results cannot settle the current trade.
  function n14PriorRef(evId,email,no) {
    if (!is14(evId) || !no || C.demo) return;
    var pin = lastOrder(evId);
    if (!pin || pin.no === no || !n14SameOrder(pin) || pin.evId !== evId ||
        n14Identity(pin.email) !== n14Identity(email) || !/^(meet|ticket)$/.test(pin.kind) || pin.pp || pin.mc ||
        !n14Count(pin.amt) || !n14Count(pin.tq) || !pin.tier || !pin.t) return;
    return {no:pin.no,amt:pin.amt,tq:pin.tq,tier:pin.tier,t:pin.t};
  }
  var n14Earlier = null;
  function n14ShowEarlier(el,name) {
    if (!el || C.demo || !S.session || !n14CurrentSession() || document.hidden || S.layers[S.layers.length-1] !== name) return;
    var slot = el.querySelector(".n14-prior"), pin = lastOrder("meet-20270214"), other = pin && pin.n14Prior;
    if (!slot || !other || !n14SameOrder(pin) || !is14(pin.evId) || pin.no === other.no ||
        !other.no || typeof other.no !== "string" || !n14Count(other.amt) ||
        !(other.t > Date.now() - 6*3600e3 && other.t <= pin.t) ||
        name === "bought" && (!S.sum || S.sum.no !== pin.no) ||
        name === "done" && (!S.done || S.done.orderNo !== pin.no || S.done.pending !== "issued")) return;
    if (!n14Earlier || n14Earlier.session !== S.session || n14Earlier.no !== pin.no || n14Earlier.prior !== other.no) {
      if (n14Earlier && n14Earlier.timer) clearTimeout(n14Earlier.timer);
      n14Earlier = { session:S.session, no:pin.no, prior:other.no, tries:0 };
    }
    var job = n14Earlier;
    function current() {
      var latest = lastOrder(pin.evId);
      return n14Earlier === job && S.session === job.session && n14CurrentSession() && n14SameOrder(pin) &&
        latest && latest.n14Prior && latest.n14Prior.no === job.prior;
    }
    function paint() {
      if (!current()) return;
      document.querySelectorAll("#tk-layers .n14-prior").forEach(function (area) {
        if (area.dataset.trade !== pin.no) return;
        var amount = "NT$" + Number(other.amt).toLocaleString("en-US");
        area.textContent = !job.matched ? o14L("查到重複付款，請勿再付。請查看退款通知或聯絡客服。",
          "Duplicate payment reported. Do not pay again. Check for a refund notice or contact support.") : o14L("上一筆重複付款 " + amount + "。請勿再付，請留意退款通知。",
          "Duplicate payment of " + amount + " on your previous order. Do not pay again. Check for a refund notice.");
        area.hidden = false;
      });
    }
    slot.dataset.trade = pin.no;
    if (job.dup) return paint();
    if (job.settled || job.reading || job.timer || job.tries >= 6 && Date.now() - job.last < 90000) return;
    function check() {
      job.timer = null;
      if (!current() || document.hidden || !/^(wallet|bought|done)$/.test(S.layers[S.layers.length-1])) return;
      job.reading = true; job.last = Date.now(); job.tries++;
      apiT("/ticket/order",{no:other.no,email:pin.email},5800).then(function (reply) {
        if (!current() || !reply || reply.error || reply.ok !== true) return;
        var old = {no:other.no,amt:other.amt,tq:other.tq,tier:other.tier,email:pin.email,evId:pin.evId};
        var r = n14CheckOrderFields(reply.order,old);
        // m139 omits the trade number. The response to the adjacent lookup
        // may warn, but cannot name an amount, issue a QR or clear either charge.
        var matched = r && [r.no,r.orderNo,r.tradeNo].indexOf(old.no) >= 0;
        if (r && r.paid === true && r.dup === true && r.ticket === "failed" && !r.late &&
            !n14UnclearPayment(r) && !r.refunded && !r.voided && r.ticketIds == null &&
            (matched || reply.order.eventId === pin.evId && r.kind === "meet" && r.payFailed === false && r.late === false)) {
          job.matched = !!matched; job.dup = true; paint();
        } else if (r && r.paid === true && r.ticket === "issued" && r.dup === false) {
          job.settled = true;
        }
      }).catch(function () {}).then(function () {
        job.reading = false;
        if (current() && !job.dup && !job.settled && job.tries < 6) job.timer = setTimeout(check,[0,6500,18000,38000,65000,75000][job.tries]);
      });
    }
    check();
  }
  document.addEventListener("visibilitychange", function () {
    var top = S.layers[S.layers.length-1];
    if (!document.hidden && /^(wallet|bought|done)$/.test(top)) n14ShowEarlier(layerEl(top),top);
  });
  function n14PriorSlot() {
    return '<div class="n14-prior" role="status" hidden></div>';
  }
  function n14OrderReply(o, lo) {
    if (!lo || !is14(lo.evId)) return o;
    return n14SameOrder(lo) ? n14CheckOrderFields(o,lo) : null;
  }
  function n14CheckOrderFields(o,lo) {
    if (!o || Array.isArray(o) || o.error || o.ok != null && o.ok !== true || o.payFailed != null && typeof o.payFailed !== "boolean" || typeof o.paid !== "boolean" || o.paid && o.payFailed ||
        (o.paid === false || o.ticket === "issued") && n14UnclearPayment(o) ||
        o.ticket === "issued" && (o.refunded || o.voided || /^(refunded|voided|cancelled|canceled)$/i.test(o.status || "")) ||
        o.email != null && n14Identity(o.email) !== n14Identity(lo.email) ||
        o.no != null && o.no !== lo.no || o.eventId != null && o.eventId !== lo.evId ||
        o.evId != null && o.evId !== lo.evId || o.orderNo != null && o.orderNo !== lo.no ||
        o.tradeNo != null && o.tradeNo !== lo.no ||
        o.ticketIds != null && !Array.isArray(o.ticketIds) ||
        o.tier && lo.tier && o.tier !== lo.tier ||
        o.qty != null && Number(lo.tq || lo.qty) > 0 && n14Count(o.qty) !== Number(lo.tq || lo.qty) ||
        o.amount != null && Number(lo.amt) > 0 && n14Count(o.amount) !== Number(lo.amt)) return null;
    return Object.assign({ eventId: lo.evId }, o);
  }
  function n14BeforeBatch(pin, evId) {
    var snapshot = pin && pin.n14Batch;
    if (!snapshot || snapshot.no !== pin.no || snapshot.e !== evId || !Array.isArray(snapshot.ids) ||
        snapshot.ids.length > 100 || !snapshot.ids.every(function (id) { return typeof id === 'string' && !!id; }) ||
        new Set(snapshot.ids).size !== snapshot.ids.length || !Number.isFinite(snapshot.at) || snapshot.at <= 0 ||
        snapshot.at > Date.now()) return null;
    // This is a list of old IDs to exclude. Its relevance depends on when the
    // order started, not when a buyer comes back to read the receipt.
    var started = Number.isFinite(pin.t) && pin.t > 0 ? pin.t : Date.now();
    if (started - snapshot.at >= 3 * 3600e3 || snapshot.at > started + 60000) return null;
    return snapshot.ids;
  }
  /* A paid/issued reply proves the state of an order. Only ticketIds or an
     exact order reference on EACH pass can put its QR on this receipt. */
  function n14Purchased(lo, status, prior, historyOnly) {
    if (!n14SameOrder(lo) || !status || status.late || status.dup || status.paid !== true || status.ticket !== "issued" || S.stale) return [];
    var qty = Number(lo.tq || status.qty || 1), links = Array.isArray(status.ticketIds) ? status.ticketIds : null;
    if (!Number.isSafeInteger(qty) || qty < 1 || status.ticketIds != null && !links ||
        links && (links.length !== qty || new Set(links).size !== qty ||
        !links.every(function (id) { return typeof id === "string" && !!id.trim(); }))) return [];
    // Only the wallet's delivery check can count a used ticket. The receipt
    // and its entry QR always use active passes only. Require exact owner IDs.
    var includeUsed = historyOnly === true && !!links && Array.isArray(S.tickets);
    var current = includeUsed ? S.tickets.filter(function (t) { return t.eventId === lo.evId; }) : ticketsFor(lo.evId);
    function code(t) { return includeUsed && t.status === "used" ? t.qrUsed : t.qr; }
    var mine = current.filter(function (t) {
      var used = includeUsed && t.status === "used" && !!t.usedAt && Number.isFinite(Date.parse(t.usedAt));
      if (!t.id || !n14HasCode(t) || t.expired || t.transferPending || t._out || (t.status !== "valid" && !used) ||
          t.buy === null || t.buy && t.buy.given || lo.tier && t.tier !== lo.tier || Array.isArray(prior) && prior.indexOf(t.id) >= 0) return false;
      var refs = [t.orderNo, t.tradeNo, t.buy && t.buy.orderNo, t.buy && t.buy.tradeNo].filter(Boolean);
      if (refs.some(function (ref) { return ref !== lo.no; })) return false;
      return links ? links.indexOf(t.id) >= 0 : refs.length > 0;
    });
    if (mine.length !== qty || new Set(mine.map(function (t) { return code(t).trim(); })).size !== qty) return [];
    // Missing legacy metadata is OK with an exact order link. Contradictory metadata is not.
    var slots = new Set(), stamps = new Set();
    for (var i = 0; i < mine.length; i++) {
      var row = mine[i], buy = row.buy || {}, pos = n14Count(buy.n);
      if (buy.price != null && n14Count(lo.amt) && n14Count(buy.price) * qty !== Number(lo.amt) ||
          buy.of != null && n14Count(buy.of) !== qty ||
          buy.n != null && (!pos || pos > qty || slots.has(pos))) return [];
      if (pos) slots.add(pos);
      if (row.agree && row.agree.at) stamps.add(row.agree.at);
      if (stamps.size > 1 || current.some(function (other) {
        return other !== row && (other.id === row.id || typeof code(other) === "string" && code(other).trim() === code(row).trim());
      })) return [];
    }
    var ids = mine.map(function (t) { return t.id; });
    return new Set(ids).size === qty ? ids : [];
  }
  function n14ReturnToWallet() {
    S.confirming = null; S.paying = null;
    payCover(false); closeSheet();
    if (window.__skySplashGo) window.__skySplashGo();
    if (S.layers[S.layers.length - 1] !== "wallet") openLayer("wallet", { front: true });
    toast(o14L("找不到這個帳號的待確認訂單，請查看我的票。", "No matching order for this account. Check My tickets."));
  }
  /* "Sent" survives a reload. A network failure says nothing about the charge.
     The order service must resolve it before another payment can start. */
  function n14Pending(evId) {
    if (!is14(evId) || !S.session || !myEmail() || C.demo) return null;
    var u = unGet(myEmail());
    return u && u.evId === evId && !u.retry ? u : null;
  }
  function n14ClearSent(no) {
    if (no && (unGet(myEmail()) || {}).no === no) lsSet("tk:unseen", null);
  }
  /* 後台清楚說「沒有扣款」或「還沒付」→ 不鎖住，可以再付。這一筆的記號留著（retry）：下一次按付款時後台先查它，
     萬一其實付過了就直接給票，不會付兩次。名額還是他的，同一張票、同一份同意不用重來。 */
  function n14Reopen(no) {
    var u = unGet(myEmail()), b = S.buy, lo = o14On() && lastOrder(b.evId);
    if (u && u.no === no && !u.confirmed) lsSet("tk:unseen", JSON.stringify(Object.assign({}, u, { retry: true })));
    S.p14Ok = no;
    if (lo && lo.no === no && lo.tier && !b.tier) { b.tier = S.buySel = lo.tier; b.tq = Number(lo.tq) || 1; }   // 關掉 App 再打開、還沒選票種 → 選回這一筆的票和張數
    if (lo && lo.no === no && lo.tier === b.tier && Number(lo.tq) === Number(b.tq)) { b.again = false; b.tSeen = b.tOk = true; }
  }
  /* 後台說付成功了 → 鎖回去，不讓他再付 */
  function n14Paid(no) {
    var u = myEmail() && unGet(myEmail());
    if (u && u.no === no && (!u.confirmed || u.retry)) lsSet("tk:unseen", JSON.stringify(Object.assign({}, u, { confirmed: true, retry: undefined })));
  }
  function n14CheckSent(evId) {
    var u = n14Pending(evId), lo = lastOrder(evId);
    if (!u) { if (o14On()) o14Sync(true); return; }
    if (!lo || lo.no !== u.no || !n14Buyer(lo)) return n14ReturnToWallet();
    awaitPurchase(evId, "meet", u.t);
  }
  function n14Result(dn, pin, os, prior, tries, fresh) {
    if (!os) return false;
    if (os.paid === false && os.payFailed === true) {
      n14Reopen(pin.no); dn.pending = "declined";
      renderLayer("done"); return true;
    }
    if (!os.paid || os.late || os.dup || os.ticket !== "issued") return false;
    var ids = fresh ? n14Purchased(pin, os, prior) : [];
    if (ids.length) {
      var receipt = sumTicketData(dn.evId, ids.length, dn.before);
      receipt.n14Ids = ids;
      receipt.n14OrderNo = pin.no;
      receipt.n14Tier = pin.tier;
      closeSheet(); sumLand(receipt); return true;
    }
    /* The payment is confirmed, even if the ticket feed is behind.
       Keep the link to the wallet instead of guessing which QR to show. */
    // An issued order with an up-to-date, reviewable wallet can be opened
    // immediately. It still cannot reveal a specific QR or clear a payment.
    var ready = fresh && n14UnlinkedGroup(pin,os);
    if (tries >= 2 || ready) {
      dn.n14WalletOnly = !!(ready || fresh && os.ticketIds == null && ticketsFor(pin.evId).some(function(t) {
        return t.tier === pin.tier && !t.orderNo && !t.tradeNo && !(t.buy && (t.buy.orderNo || t.buy.tradeNo)) &&
          !t._out && !t.expired && !t.transferPending && t.status === "valid" && n14HasCode(t) &&
          t.buy !== null && !(t.buy && t.buy.given) && (!prior || prior.indexOf(t.id) < 0);
      }));
      if (dn.n14WalletOnly) n14RecordReview(pin,os,null);
      dn.pending = "issued"; n14FollowOrder(dn);
      renderLayer("done"); return true;
    }
    return false;
  }
  function n14DeclinedBack() {
    var d = S.done, lo = d && lastOrder(d.evId);
    if (!d || d.pending !== "declined" || !lo || d.orderNo !== lo.no || !n14Buyer(lo)) return n14ReturnToWallet();
    n14Reopen(lo.no); S.done = null; n14Fresh();
    if (S.layers.indexOf("checkout") >= 0 && o14On()) {
      renderLayer("checkout"); back(true); evReload(); p14Again(); return;
    }
    landOn(function () { reopenTicket(d.evId, lo.tier); p14Again(); });
  }
  /* An unpaid lookup is a snapshot, not a final rejection. A bank can settle
     after the lookup. Submitted orders (including 3DS) stay on the status path.
     Only n14Result's explicit payFailed or the strict /pay cases permit retry. */
  function n14Unpaid(dn, pin, os, tries) {
    if (!os || os.paid !== false || os.payFailed || tries < 2) return false;
    var marker = unGet(pin.email);
    if (marker || dn.sent || (S.ost && S.ost.paid)) return false;
    // A reservation that never submitted a payment may return to checkout.
    n14Reopen(pin.no);
    backUnpaid({ kind: "ticket", evId: pin.evId, no: pin.no, email: pin.email, tier: pin.tier || "" }, function () {
      if (!n14CurrentSession() || !n14SameOrder(pin)) return;
      n14Paid(pin.no); S.done = dn; awaitPurchase(pin.evId, "meet");
    });
    n14Fresh();
    return true;
  }
  /* 斷線或後台沒回應之後：票況、已購張數自己重抓一次，不用粉絲按「重新整理票況」才能付 */
  function n14Fresh(accountLimit) {
    if (accountLimit || n14BuyBlock()) Promise.all([evReload(), loadMine(true, !!accountLimit)]).then(function () { if (o14On()) o14Sync(true); });
  }
  /* Do not turn a confirmed payment back into an invitation to pay. A saved
     marker can only prevent a retry. A receipt still requires fresh server data. */
  function n14AcceptStatus(os, pin) {
    if (!os || !n14SameOrder(pin)) return false;
    var u = n14Pending(pin.evId);
    if (u && u.no !== pin.no) return false;
    if (!os.paid && (S.ost && S.ost.paid || u && u.confirmed === true)) return false;
    if (os.paid) n14Paid(pin.no);
    return true;
  }
  function n14FollowOrder(dn) {
    if (!dn || !dn.orderNo || dn.n14Following || !is14(dn.evId) || !S.session) return;
    var pin = lastOrder(dn.evId), wait = [3800, 6700, 12000, 15000, 15000, 18000, 18000, 18000, 22000, 25000, 26000];
    if (!pin || pin.no !== dn.orderNo) return;
    dn.n14Following = true;
    function active() {
      return !document.hidden && S.done === dn && (dn.pending === "slow" || dn.pending === "issued") &&
        S.layers[S.layers.length - 1] === "done" && S.session && n14CurrentSession() &&
        !(S.ost && S.ost.ticket === "failed") && n14SameOrder(pin);
    }
    function later() {
      if (!active() || !wait.length) return;
      setTimeout(query, wait.shift());
    }
    function query() {
      if (!active()) return;
      orderStatus(dn.evId, 5000).then(function (os) {
        if (!active() || !n14AcceptStatus(os, pin)) return;
        S.ost = os;
        if (os.paid && os.ticket === "issued" && !os.late && !os.dup) {
          var at = Date.now();
          return loadMine(true, !pin.mc).then(function () {
            if (active()) n14Result(dn, pin, os, dn.prior, 3, S.lastFetch >= at);
          });
        }
        if (!n14Result(dn, pin, os, dn.prior, 3, false) && !n14Unpaid(dn, pin, os, 3)) renderLayer("done");
      }).then(later, later);
    }
    later();
  }
  function lastOrder(evId) {
    var o = null; try { o = JSON.parse(localStorage.getItem("tk:lastorder") || "null"); } catch (e) {}
    if (!o || !o.no || !o.email || evId && o.evId && o.evId !== evId) return null;
    if (Date.now() - (o.t || 0) < 6 * 3600e3) return o;
    var u = o.evId && is14(o.evId) && unGet(o.email);
    return u && u.evId === o.evId && u.no === o.no ? o : null;
  }
  function orderStatus(evId, ms) {   // B518T：加逾時（預設 7 秒），後台很慢時回 null
    var o = lastOrder(evId); if (C.demo || !o) return Promise.resolve(null);
    if (is14(evId) && !n14Buyer(o)) return Promise.resolve(null);
    // Use the current wallet identity only on an authenticated 2/14 ticket lookup.
    // A return from the bank before login keeps the original status-only request.
    var body = { no:o.no, email:o.email };
    if (is14(evId) && o.evId === evId && /^(meet|ticket)$/.test(o.kind) && !o.pp && !o.mc &&
        n14CurrentSession() && n14TestApi()) body.session = S.session;
    return apiT("/ticket/order", body, ms).then(function (j) {
      if (body.session && (S.session !== body.session || !n14CurrentSession())) return null;
      return j && (is14(evId) ? j.ok === true && !j.error : j.ok) && j.order ? n14OrderReply(j.order, o) : null;
    }).catch(function () { return null; });
  }
  function payingText(kind, os) {   // 付款已確認（後台說的）才改字；沒確認就不動
    if (!os || !os.paid) return; if (document.querySelector(".tk-layer[data-layer=done] .p14")) return renderLayer("done");
    var e = document.getElementById("tk-paye"), h = document.getElementById("tk-payh"), n = document.getElementById("tk-payn"); if (!h) return;   // B359T：確認中改在成功頁（票）或彈窗（PhotoPass）
    if (e) e.textContent = "Payment confirmed";
    if (os.ticket === "failed") { h.textContent = "付款已確認，票券還在處理"; if (n) n.textContent = "我們會盡快補發，不需要重新購買。"; }
    else { h.textContent = kind === "pp" ? "付款已確認，PhotoPass 開通中…" : "付款成功，票券準備中…"; var rc = document.getElementById("tk-payr"); if (rc && !rc.innerHTML && kind !== "pp") rc.innerHTML = sumRecap(os.eventId); if (n && kind !== "pp") n.textContent = "付款已經成功。人多的時候票會排隊出，最多一兩分鐘，別關掉這個畫面，也不需要重新購買。"; }   // B417T：原本還留著「通常幾秒內就好」
  }
  function p14Sure(evId, kind, sent) { payCover(true); sheet(p14Chk(evId)); S.confirming = { evId: evId }; awaitPurchase(evId, kind, sent || Date.now()); }   /* B638T：送出去了、結果不明 → 馬上換成「正在確認付款結果」，不讓他看到還能按的付款鈕 */
  function awaitPurchase(evId, kind, sent) {   // sent＝剛按過「確認付款」但不知道結果的時間：多等一下再說沒付
    if (is14(evId) && kind !== "pp" && !C.demo) {
      n14LeaveBank();
      var stamp;
      try { stamp = JSON.parse(lsGet("tk:paying") || "null"); } catch (e) {}
      if (stamp && stamp.evId === evId && (!stamp.no || stamp.no === (lastOrder(evId) || {}).no)) lsSet("tk:paying", null);
    } else try { localStorage.removeItem("tk:paying"); } catch (e) {}
    if (is14(evId) && kind !== "pp" && !C.demo && !n14Buyer(lastOrder(evId))) return n14ReturnToWallet();
    if (!S.session && !C.demo && is14(evId) && kind !== "pp") return n14Restore(lastOrder(evId), kind);
    if (!loggedIn()) { var lc = kind !== "pp" ? lastOrder(evId) : null; return lc && lc.ck && !C.demo ? claimByKey(evId, kind, lc) : claimSheet(evId, kind); }   // B405T：付款的這支手機用取票鑰匙直接收票，不用信箱驗證碼
    var lo = kind !== "pp" ? lastOrder(evId) : null;   // B379T：先問後台這筆付了沒；沒付就直接說「還沒收到付款」，不再轉圈等
    if (lo && is14(evId) && !C.demo) return awaitRun(evId, kind, sent || (n14Pending(evId) || {}).t);
    if (lo && !C.demo) return orderStatus(evId).then(function (os) {
      if (os && os.paid === false) return confirmPaid({ kind: "ticket", evId: evId, startMs: lo.t || Date.now(), no: lo.no, email: lo.email, tier: lo.tier || "", mc: lo.mc || "", mq: lo.mq || 0, qty: lo.tq || 1, amt: lo.amt || 0, sent: sent || 0 }, function (os2) { S.ost = os2; awaitRun(evId, kind); });   // B401T：先等後台確認，不馬上說沒付
      if (os) S.ost = os; awaitRun(evId, kind, sent);
    });
    awaitRun(evId, kind, sent);
  }
  function awaitRun(evId, kind, sent) {
    var prevB = S.done && S.done.evId === evId && S.done.before >= 0 ? S.done.before : -1, sure = prevB >= 0;   // B418T：按「重新確認」時沿用第一次的付款前張數
    var guarded = is14(evId) && kind !== "pp" && !C.demo, pin = guarded ? lastOrder(evId) : null;
    var prior = guarded && S.done && S.done.orderNo === (pin || {}).no ? S.done.prior : null;
    if (guarded && !n14Buyer(pin)) return n14ReturnToWallet();
    if (guarded && n14Pending(evId) && o14On()) o14Sync(true);
    if (kind !== "pp") { S.confirming = null; closeSheet(); S.ost = guarded && S.done && S.done.orderNo === pin.no && S.ost && S.ost.paid ? S.ost : null; S.done = { evId: evId, pending: "check", kind: kind, sent: sent || 0 }; openLayer("done"); payCover(false); }   // B359T：票的付款確認直接在成功頁，不另外跳彈窗
    else { openLayer("wallet"); payCover(false); }
    /* B563T：(1) 先把票夾載回來，再記「付款前有幾張」。剛回到 App 時票夾還沒載到（0 張），原本就有票的人會被當成「這筆的票到了」，票還沒出就跳購買成功、列的還是舊票。
       票夾載不到但有付款前記下的張數（bf）→ 直接用它。(2) 人已經離開確認頁（或又按一次重新確認）→ 這一輪不再查，也不再把人拉去成功頁 */
    var dn = kind !== "pp" ? S.done : null, left = function () { return !!dn && (S.done !== dn || S.layers.indexOf("done") < 0); };
    (kind !== "pp" && S.session && !S.lastFetch ? Promise.race([loadMine(true, guarded && !pin.mc), new Promise(function (r) { setTimeout(r, 5000); })]) : Promise.resolve()).then(function () {
    if (left()) return;
    var before = kind === "pp" ? -1 : ticketsFor(evId).length;
    try { var bf = JSON.parse(sessionStorage.getItem("tk225:bf") || "null"); if (bf && bf.e === evId && kind !== "pp" && (!guarded || bf.no === pin.no) && Date.now() >= bf.at && Date.now() - bf.at < 3 * 3600e3) { before = S.lastFetch ? Math.min(before, bf.n) : bf.n; sure = true; if (guarded && bf.no === pin.no && Array.isArray(bf.ids)) prior = bf.ids; } sessionStorage.removeItem("tk225:bf"); } catch (e) {}   // B225T：付款通知先到時也能判斷
    // A bank redirect may restore a previous tab's sessionStorage. Prefer the
    // pre-checkout ID set attached to THIS saved order, never an unrelated tab.
    // It is a negative filter only. Payment, issuance and a fresh wallet are
    // still checked independently. No QR or holder information is copied.
    var snapshot = guarded && n14BeforeBatch(pin, evId);
    if (snapshot) { prior = snapshot; before = prior.length; }
    if (prevB >= 0) before = Math.min(before, prevB);
    if (kind !== "pp" && S.done) S.done.before = before;
    if (guarded && dn) { dn.prior = prior; dn.orderNo = pin.no; }
    var tries = 0, lo0 = kind === "pp" ? null : sumOrder(evId), need = Number(lo0 && lo0.tq) || 1, partTries = 0;   // B418T：一筆買多張 → 等整筆的票，不是第一張進來就算完成
    if (kind === "pp") { S.ost = null; sheet('<div class="tk-big"><div class="tk-spin"></div><div class="tk-eyebrow" id="tk-paye">Checking</div><h3 id="tk-payh">' + (kind === "pp" ? "正在確認付款和 PhotoPass…" : "正在確認付款和票券…") + '</h3><div class="tk-hint" id="tk-payn">通常幾秒內就好，別關掉這個畫面。</div></div>'); }   /* B356T：票還沒出現前不說「付款成功」（回站網址不帶付款結果） */
    (function poll() {
      if (left()) return;   /* B563T */
      var latest = null, checkedAt = Date.now();
      var osP = orderStatus(evId, 5000).then(function (os) {
        if (!os || left() || guarded && !n14AcceptStatus(os, pin)) return;
        latest = S.ost = os; payingText(kind, os);
      });
      Promise.race([loadMine(true, guarded && !pin.mc), new Promise(function (r) { setTimeout(r, 5000); })]).then(function () { return osP; }).then(function () {   // B518T：後台很慢時每一輪最多等 5 秒，三輪後就出「重新確認」的畫面，不一直轉
        if (left()) return;   /* B563T */
        if (guarded && !n14SameOrder(pin)) return n14ReturnToWallet();
        /* B418T：不知道付款前有幾張（換裝置、重新登入）時，票夾裡的舊票不能算這筆，要後台說票出了才算 */
        if (!guarded && kind !== "pp" && !sure && S.ost && S.ost.paid && S.ost.ticket === "issued" && ticketsFor(evId).length - before < need && ticketsFor(evId).length >= need) { before = ticketsFor(evId).length - need; if (S.done) S.done.before = before; }   // B435T：同一筆再回來一次（從綠界頁按返回）：後台說票已出，票夾裡的就是這筆，不再轉 3 分鐘
        var have = ticketsFor(evId).length - before, hold = S.ost && (S.ost.ticket === "preparing" ? S.ost.paid || !sure : !sure && S.ost.ticket === "waiting"), got = kind === "pp" ? (S.photopass.indexOf(evId) >= 0) : (!hold && (have >= need || (have > 0 && ++partTries >= 8)));   // 只到一部分：等約 15 秒，之後在摘要頁照實寫「還有幾張準備中」
        if (S.ost && S.ost.paid && S.ost.ticket === "failed") return purchaseSlow(evId, kind);   /* 這一筆沒出票（付兩次、太晚付）：先說原因 */
        if (guarded) {
          if (latest && (n14Result(dn, pin, latest, prior, tries, S.lastFetch >= checkedAt) || n14Unpaid(dn, pin, latest, tries))) return;
          got = false;
        }
        if (got) { S.layers.forEach(renderLayer); return purchaseDone(evId, kind, kind === "pp" ? 1 : have, before); }   // B405T：出票失敗（含付款太晚、名額已讓出）→ 馬上說原因，不要等 3 分鐘
        if (++tries >= (guarded ? 3 : S.ost && S.ost.paid ? 100 : 3)) return purchaseSlow(evId, kind);   // B379T：後台沒說已付款就最多等 5 秒 → B403T：已付款、票在排隊就最多等 3 分鐘（50 人同時付款時後台一張一張出）
        setTimeout(poll, 1800);
      }).catch(function () { if (++tries >= 8) purchaseSlow(evId, kind); else setTimeout(poll, 1800); });
    })();
    });   /* B563T */
  }
  /* ===== B418T（CÉON 11/04 選定 C 方案）：購買成功摘要 =====
     後台確認付款、而且票（或周邊訂單）真的存在才出現；停在這裡等使用者自己按，不會自己消失。
     只寫確定的事：張數看票夾、周邊看後台訂單；還沒到的就寫「準備中／確認中」。
     信：後台說寄出了才寫「已寄出」。音效、震動失敗都不影響畫面。 */
  var IC_SUM_T = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h24v5a3 3 0 0 0 0 5v4H4v-4a3 3 0 0 0 0-5z"/><path d="M12 13h8M12 18h8"/></svg>';
  var IC_SUM_G = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="12" width="22" height="15" rx="2"/><path d="M3.5 12h25M16 12v15"/><path d="M16 12c-3.6 0-6.3-1.6-6.3-3.7S11.8 5 13.3 5.8c1.500.8 2.7 3.5 2.7 6.2zM16 12c3.6 0 6.3-1.6 6.3-3.7S20.2 5 18.7 5.8c-1.500.8-2.7 3.5-2.7 6.2z"/></svg>';
  var IC_SUM_P = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="9" width="24" height="17" rx="3"/><circle cx="16" cy="17.5" r="4.5"/><path d="M11 9l2-3h6l2 3"/></svg>';
  var IC_SUM_M = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:18px;height:18px;flex:none;margin-top:3px"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/></svg>';
  function sumMail(head, en) { return '<p class="tk-sum-mail" style="display:flex;gap:8px;justify-content:center;align-items:flex-start">' + IC_SUM_M + '<span>' + head + (en ? " Can’t find it? Check spam." : "沒看到請查垃圾信件") + '</span></p>'; }   // B472T（CÉON 11/09）：付款成功頁一律提醒查垃圾信件，加信封圖示；買票、周邊、卡包同一句
  function sumDay(evId) { var ev = buyEvent(evId) || eventById(evId), t = ev && tw(ev.startAt); if (!t) return ""; return sxEN() ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][t.getUTCMonth()] + " " + t.getUTCDate() : (t.getUTCMonth() + 1) + " 月 " + t.getUTCDate() + " 日"; }   // 日期跟著場次，不寫死
  function sumOrder(evId) { return (C.demo ? S.demoLo : lastOrder(evId)) || null; }
  function sumTicketData(evId, added, before) {
    var lo = sumOrder(evId) || {}, tq = Number(lo.tq) || 0, n = Math.max(1, tq ? Math.min(added, tq) : added);
    return { kind: "ticket", evId: evId, no: lo.no || "", before: before, want: tq || n, have: n, mc: lo.mc || "", mq: Number(lo.mq) || 0, amt: Number(lo.amt) || 0, pp: !!lo.pp };
  }
  function sumRec(d) {   // 這筆的周邊訂單（後台給的才算）
    if (d.kind === "ticket" && !d.mc) return null;
    return S.morders.filter(function (o) { return d.no && o.tradeNo === d.no; })[0] || null;
  }
  function sumPart(d) { return d.kind === "ticket" && d.have < d.want; }
  function sumWaitM(d) { return d.kind === "ticket" && !!d.mc && !sumRec(d); }
  function sumNew(d) {   // 這筆買到的票：周邊訂單記了票號就照票號，不然取最新的 N 張
    var mine = ticketsFor(d.evId), rec = sumRec(d), ids = rec && rec.ticketIds;
    if (d.n14Ids) return mine.filter(function (t) {
      if (d.n14Ids.indexOf(t.id) < 0 || !n14HasCode(t) || t.expired || t.transferPending ||
          t.status !== "valid" || t.buy === null || t.buy && t.buy.given || d.n14Tier && t.tier !== d.n14Tier) return false;
      return [t.orderNo, t.tradeNo, t.buy && t.buy.orderNo, t.buy && t.buy.tradeNo].every(function (v) { return !v || v === d.n14OrderNo; });
    }).sort(awOrd);
    if (ids && ids.length) { var by = mine.filter(function (t) { return ids.indexOf(t.id) >= 0; }); if (by.length) return by.sort(seatCmp); }
    return mine.map(function (t, i) { return { t: t, i: i }; }).sort(function (a, b) { return String(a.t.issuedAt || "").localeCompare(String(b.t.issuedAt || "")) || a.i - b.i; }).slice(-d.have).map(function (x) { return x.t; }).sort(seatCmp);
  }
  function sumItems(d, rec) {   // 周邊一項一行；雙件組算一項
    var mi = mInfo(d.evId), I = mi && mi.m.items, code = rec ? rec.code : (d.code || d.mc), q = Number(rec ? rec.qty : (d.qty || d.mq)) || 1;
    if (!rec && d.mc && mi) { var rr = mResolve(mi, d.mc); if (rr) code = rr.code; }
    var imgOf = function (k) { return I && I[k] && I[k].img ? asset(I[k].img) : ""; };
    if (I && code !== "s") {
      var it = rec && rec.items ? rec.items : code === "bh" ? { b: q, h: q } : null, ks = it ? Object.keys(it).filter(function (k) { return I[k]; }) : [];
      if (ks.length) return ks.map(function (k) { return { label: mNm(I[k], k), qty: Number(it[k]) || q, img: imgOf(k) }; });
    }
    var label = I ? mLbl(d.evId, code) : String(d.label || "").replace(/\s*[×x]\s*\d+$/, "");
    return [{ label: label || (sxEN() ? "Merch" : "周邊商品"), qty: q, img: imgOf(code) || d.img || "" }];
  }
  function sumRow(act, icon, title, subs, right) {
    return '<button type="button" class="tk-sum-row" data-act="' + act + '"><span class="ic">' + icon + '</span><span class="tx"><b>' + esc(title) + '</b>' + subs.filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</span><em>' + esc(right) + '</em><i aria-hidden="true">›</i></button>';
  }
  function movedHTML(evId) {   // 改派（CÉON 11/05 定）：晚付、原位被買走時，購買成功畫面要說清楚換到哪裡
    var mv = S.ost && S.ost.eventId === evId && S.ost.moved, en = sxEN(); if (!mv || !mv.length) return "";
    return '<div class="tk-moved" role="status">' + mv.map(function (x) { return '<div>' + esc(en ? "Your seat " + x.from + " was sold before your payment went through, so you were moved to the nearest open seat, " + x.to + "." : "你原選的 " + x.from + " 在付款完成前被買走，已改派最近的空位 " + x.to + "。") + '</div>'; }).join("") + '</div>';
  }
  function sumHTML() {
    var d = S.sum; if (!d) return "";
    if (d.kind === "pack") return sumPackHTML(d);
    var en = sxEN(), ev = eventById(d.evId) || buyEvent(d.evId) || {}, evn = ev.name || "CHANCE", rec = sumRec(d), hasT = d.kind === "ticket", part = sumPart(d), waitM = sumWaitM(d);
    var mode = rec ? rec.mode : (d.mode || "pickup"), unit = en ? "" : " 組", rows = "";
    if (hasT) {
      var nos = sumNew(d).map(function (t) { return t.seatId ? seatTag(t) : ""; }).filter(Boolean).join("・");
      rows += sumRow("sum-tickets", IC_SUM_T, is14(d.evId) && sumNew(d)[0] ? r14Tn(sumNew(d)[0].tier, sumNew(d)[0].tierName) : en ? "Entry ticket" : "入場票", [is14(d.evId) ? md(ev.startAt) + (en ? " " : "（" + wk(ev.startAt).slice(-1) + "）") + hm(ev.startAt) : evn, nos, part ? (en ? (d.want - d.have) + " more on the way" : "還有 " + (d.want - d.have) + " 張準備中") : ""], (part ? d.have + " / " + d.want : d.have) + (en ? "" : " 張"));
    }
    if (d.kind === "merch" || d.mc) sumItems(d, rec).forEach(function (m) {
      var how = waitM ? (en ? "Order being confirmed" : "周邊訂單確認中") : mode === "ship" ? (en ? "Ships after the event" : "活動後寄出") : (en ? "Pick up at the event" : "現場領取");
      rows += sumRow("sum-merch", m.img ? '<img src="' + esc(m.img) + '" alt="" onerror="this.style.visibility=\'hidden\'">' : IC_SUM_G, m.label, [how], (en ? "× " : "") + m.qty + unit);
    });
    if (d.pp && S.photopass.indexOf(d.evId) >= 0) rows += '<div class="tk-sum-row plain"><span class="ic">' + IC_SUM_P + '</span><span class="tx"><b>' + (en ? "Birthday wall photo" : "生日牆合照") + '</b><span>' + (en ? "Added" : "已加購") + '</span></span></div>';
    var next = "";
    if ((d.kind === "merch" || d.mc) && !waitM) next = mode === "ship" ? (en ? "Ships after the event — the tracking number goes to your email" : "活動後寄出，追蹤號碼會寄到你的 Email") : '<b>' + esc(md(ev.startAt)) + '</b> ' + (en ? "On the day, show your ticket QR at the long table beside Hall A (8F) to pick up." : "生日會當天，到8F A 廳旁長桌出示票券 QR 領取。");   /* B563T（CÉON 11/14）：領周邊只要出示票券 QR，同一句話到處都一樣 */
    else if (waitM) next = en ? "Your payment is confirmed. No need to buy again — check Merch Orders in a moment." : "付款已確認，不用重新購買，稍後可到「周邊訂單」查看。";
    var total = (rec && Number(rec.amount)) || d.amt || 0, mp = rec && hasT ? Number(rec.mprice) || 0 : 0, fee = rec && !hasT ? Number(rec.fee) || 0 : 0, sub = "";
    if (total) sub += '<div class="tk-sum-amt"><span>' + (en ? "Order total" : "本筆訂單合計") + '</span><b>' + nt(total) + '</b></div>';
    if (mp) sub += '<div class="tk-sum-amt s"><span>' + (en ? "Includes merch" : "其中周邊") + '</span><b>' + nt(mp) + '</b></div>';
    if (fee) sub += '<div class="tk-sum-amt s"><span>' + (en ? "Includes shipping" : "其中運費") + '</span><b>' + nt(fee) + '</b></div>';
    if (d.no) sub += '<div class="tk-sum-amt s"><span>' + (en ? "Order no." : "訂單編號") + '</span><b>' + esc(String(d.no)) + '</b></div>';
    var pe = hasT && !part ? ecpgPaidInfo(d.evId, d.no) : null;   /* P9：站內付付款的票 → 付款明細卡（訂單編號、付款方式、座位、金額、狀態）取代上面的小字合計 */
    if (pe) {
      var kv = function (k, v, c) { return '<div class="tk-sum-pd-r' + (c ? " " + c : "") + '"><span>' + k + '</span><b>' + esc(v) + '</b></div>'; };
      sub = kv(en ? "Order no." : "訂單編號", String(d.no)) + kv(en ? "Paid with" : "付款方式", is14(d.evId) && /^(信用卡|Credit card|Card)$/i.test(pe.m || "") ? o14L("信用卡","Credit card") : pe.m || (en ? "Card" : "信用卡")) + ((nos || pe.seat) ? kv(en ? "Seat" : "座位", nos || pe.seat) : "") + kv(en ? "Amount" : "金額", nt(total)) + (mp ? kv(en ? "Includes merch" : "其中周邊", nt(mp), "s") : "") + kv(en ? "Status" : "狀態", en ? "Paid" : "已付款", "st");
    }   // B469T（CÉON 11/09）：訂單編號跟綠界一樣顯示完整，卡包本來就是完整
    var mailed = hasT ? !!(S.ost && S.ost.paid && S.ost.emailed && S.ost.eventId === d.evId) : !!d.emailed;
    var h = '<div class="tk-sum-hd' + (is14(d.evId) && hasT ? " n14-receipt" : "") + '"><div class="tk-sum-ck" aria-hidden="true">' + (part ? '<div class="tk-spin"></div>' : '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg>') + '</div>' +
      '<h2 id="tk-sum-h" tabindex="-1">' + (part ? (en ? "Paid — tickets on the way" : "付款成功，票券準備中") : is14(d.evId) && hasT ? o14L("購票成功，共 " + d.have + " 張", d.have > 1 ? "All set: " + d.have + " tickets" : "All set: 1 ticket") : hasT ? (en ? "We’re really going to meet." : "太好了，我們真的要見面了。") : (en ? "Purchase complete" : "購買成功")) + '</h2>' +
      (is14(d.evId) && hasT && !part ? '</div>' :
       '<p>' + (part ? (en ? "No need to buy again. Tickets show up here as soon as they’re ready." : "不用重新購買，票一好就會出現在這裡。") : hasT ? (en ? "Your purchase is complete and your ticket is ready." : "購票完成，你的票已經準備好了。") : (en ? "Your purchase is complete" : "已完成 " + esc(evn) + " 的購買")) + '</p>' + (hasT && !part && sumDay(d.evId) ? '<p>' + (en ? "We can’t wait to spend " + sumDay(d.evId) + " with you." : sumDay(d.evId) + "，期待和你一起度過這一天。") + '</p>' : '') + '</div>');
    if (hasT && is14(d.evId)) h += n14PriorSlot();
    if (hasT) h += movedHTML(d.evId);
    var v2h = hasT ? sumV2(d) : ""; h += v2h;
    var foot = '<div class="tk-sum-foot"><button type="button" class="tkb-cta wide" data-act="' + (hasT ? "sum-tickets" : "sum-merch") + '">' + (hasT ? (en ? "View my tickets" : "查看我的票") : (en ? "View merch orders" : "查看周邊訂單")) + ' <i>›</i></button></div>', up14 = is14(d.evId) && !!v2h; if (up14) h += foot;   /* B638T：2/14 按鈕放在票的正下面，不用再往下捲兩頁 */
    h += '<div class="tk-sum-card">' + rows + '</div>';
    var mq = !waitM && rec ? mQrHTML(rec) : "";
    if (mq) h += '<div class="tk-sum-mq">' + mq + '<p>' + (en ? "Show this QR to staff to pick up your merch." : "給工作人員掃這個 QR，就可以領周邊。") + '</p></div>'; else if (next) h += '<p class="tk-sum-next">' + next + '</p>';
    if (pe) ecpgCss();
    if (sub) h += pe ? '<div class="tk-sum-pd">' + sub + '</div>' : '<div class="tk-sum-sub">' + sub + '</div>';
    var mto = esc(maskEmail(d.email || myEmail()) || (en ? "your email" : "你的信箱"));
    if (is14(d.evId) && hasT) h += sumMail(mailed ? o14L("門票信已寄到 " + esc(d.email || myEmail()) + "，", "Ticket email sent to " + esc(d.email || myEmail()) + ".") : o14L("門票信會寄到 " + esc(d.email || myEmail()) + "，", "Your ticket email goes to " + esc(d.email || myEmail()) + "."), en);   /* 打錯信箱當場就看得到 */
    else h += sumMail(hasT ? (mailed ? (en ? "Ticket email sent." : "門票信已寄出，") : (en ? "Your ticket email goes to " + mto + "." : "門票信會寄到 " + mto + "，")) : (mailed ? (en ? "Confirmation email sent." : "確認信已寄出，") : (en ? "Confirmation goes to " + mto + "." : "確認信會寄到 " + mto + "，")), en);   // B472T：沒確認寄出也提醒（寫「會寄到」）
    if (!part) h += '<p class="tk-sum-refund" style="margin:6px 20px 14px;text-align:center;text-wrap:balance;font-size:16px;line-height:1.5;opacity:.85">' + esc(is14(d.evId) && hasT ? (r14Late() ? o14L("一般退票期限已過，可以轉讓給朋友。", "The refund period has ended. You can transfer your ticket to a friend.") : o14L("2/4（含）前可退票，手續費 10%。寄信到 " + R14M + "，附上票號。", "Refunds until Feb 4 with a 10% fee. Email " + R14M + " with your ticket number.")) : refundTx()) + '</p>';   /* B565T：退款寫信 */
    /* 主按鈕貼在畫面底部：買很多項、內容超過一頁時也不用往下滑才找得到 */
    if (!up14) h += foot;
    h += '<div class="tk-sum-acts">' + (part || waitM ? '<button type="button" class="tkb-cta ghost wide" data-act="sum-recheck">' + (en ? "Check again" : "重新確認") + ' <i>↻</i></button>' : '') +
      (hasT && !part && sumCanBuy(d) ? '<button type="button" class="tkb-cta ghost wide" data-act="sum-rebuy">' + (en ? "Buy another ticket" : "再買一張") + '</button>' : '') +
      '<button type="button" class="tkb-cta ghost wide" data-act="sum-shop">' + (en ? "Back to SHOP" : "回到 SHOP") + '</button>' +
      (part ? '' : '<button type="button" class="merch-success-sound" data-act="merch-success-sound">' + (en ? "Play success sound" : "播放成功提示音") + '</button>') + '</div>';
    return '<div class="tkb tk-sum' + (v2h ? ' has-v2' : '') + '">' + h + '</div>';
  }
  /* 卡包不在「我的票」裡，沒有訂單頁可去：主按鈕是回到 SHOP，訂單編號和確認信才是之後查詢的依據。舊的待查資料沒有商品明細就不猜 */
  function sumPackHTML(d) {
    var en = sxEN(), known = d.qty > 0, how = d.how;
    var sub = how === "pickup" ? (en ? "Pick up at the event" : "現場領取") : how === "tw" ? (en ? "Shipped in Taiwan" : "台灣寄送") : how === "intl" ? (en ? "International shipping" : "海外寄送") : (en ? "Order confirmed" : "訂單已確認");
    var row = '<div class="tk-sum-row plain"><span class="ic">' + (d.img ? '<img src="' + esc(d.img) + '" alt="" onerror="this.style.visibility=\'hidden\'">' : IC_SUM_G) + '</span><span class="tx"><b>' + esc(d.label || (en ? "Card pack" : "卡包")) + '</b><span>' + esc(sub) + '</span></span>' + (known ? '<em>' + (en ? "× " + d.qty : d.qty + " 包") + '</em>' : '') + '</div>';
    var next = how === "pickup" ? (en ? "12/27 birthday party · the long table beside Hall A (8F)" : "12/27 生日會當天・8F A 廳旁長桌領取") : how === "tw" ? (en ? "Ships within 7 working days. We’ll email the tracking number." : "付款後 7 個工作天內寄出，寄出時會通知追蹤號碼") : how === "intl" ? (en ? "Ships by international small packet. We’ll email the tracking number." : "海外 e 小包寄出，寄出時會通知追蹤號碼") : "";
    var amt = (d.amt ? '<div class="tk-sum-amt"><span>' + (en ? "Order total" : "本筆訂單合計") + '</span><b>' + nt(d.amt) + '</b></div>' : '') + (d.no ? '<div class="tk-sum-amt s"><span>' + (en ? "Order no." : "訂單編號") + '</span><b>' + esc(d.no) + '</b></div>' : '');
    return '<div class="tkb tk-sum"><div class="tk-sum-hd"><div class="tk-sum-ck" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg></div><h2 id="tk-sum-h" tabindex="-1">' + (en ? "Purchase complete" : "購買成功") + '</h2><p>' + (en ? "Your card pack order is confirmed" : "卡包訂單已確認") + '</p></div>' +
      '<div class="tk-sum-card">' + row + '</div>' + (next ? '<p class="tk-sum-next">' + esc(next) + '</p>' : '') + (amt ? '<div class="tk-sum-sub">' + amt + '</div>' : '') +
      sumMail(en ? "Confirmation goes to " + esc(maskEmail(d.email)) + "." : "確認信會寄到 " + esc(maskEmail(d.email)) + "，", en) +   // B472T：加信封圖示
      '<p class="tk-sum-refund" style="margin:6px 20px 14px;text-align:center;text-wrap:balance;font-size:16px;line-height:1.5;opacity:.85">' + esc(refundTx()) + '</p>' +   /* B565T：退款寫信 */
      '<div class="tk-sum-foot"><button type="button" class="tkb-cta wide" data-act="sum-shop">' + (en ? "Back to SHOP" : "回到 SHOP") + ' <i>›</i></button></div>' +
      '<div class="tk-sum-acts"><button type="button" class="merch-success-sound" data-act="merch-success-sound">' + (en ? "Play success sound" : "播放成功提示音") + '</button></div></div>';
  }
  function sumFx(el) {   // 成功的動畫、聲音、震動，每筆只放一次；票還沒到齊不放
    var d = S.sum; if (!d || d.fx || sumPart(d)) return; d.fx = 1;
    hap([20, 40, 20]); merchSuccessSound();
    setTimeout(function () { try { var c = el.querySelector(".tk-sum-ck"); if (c) goldSpark(c, 18, 84); } catch (e) {} }, 300);
  }
  function sumStop() { clearTimeout(S.sumT); S.sumT = 0; S.sum = null; }
  function sumWatch(now) {   // 票還沒到齊、周邊訂單還沒出現：每 3 秒再看一次，最多 1 分鐘；之後靠「重新確認」
    var d = S.sum; if (!d) return; clearTimeout(S.sumT);
    if (now) d.tries = 0;
    if (!sumPart(d) && !sumWaitM(d)) return;
    S.sumT = setTimeout(function () {
      if (S.sum !== d) return;
      loadMine(true).then(function () {
        if (S.sum !== d) return;
        d.have = Math.min(d.want, Math.max(d.have, ticketsFor(d.evId).length - d.before));
        renderLayer("bought");
        if (++d.tries < 20) sumWatch();
      }, function () { if (S.sum === d && ++d.tries < 20) sumWatch(); });
    }, now ? 0 : 3000);
  }
  /* 把購買流程的頁面和歷史都退掉再開新頁，之後按一次返回就回 SHOP；中間用黑底蓋住，看不到 SHOP 閃一下 */
  function landOn(fn, openingTicket) {
    var cv = document.createElement("div"), root = document.documentElement; cv.className = "tk-sum-cover"; document.body.appendChild(cv); root.classList.add("tk-paywait");   // B433T：換頁的空檔也不跳「已經買過？」
    if (openingTicket) {
      cv.classList.add("n14-opening");
      cv.setAttribute("role","status");
      cv.textContent = o14L("正在開啟票券…","Opening your tickets…");
    }
    var go = function () { try { fn(); } finally { root.classList.remove("tk-paywait"); if (window.__skySplashGo) window.__skySplashGo(); setTimeout(function () { cv.remove(); }, 200); } }, nL = S.layers.length;   // B469T：結果頁出來就收開場畫面
    if (!nL) return go();
    /* B638T（票務線查到）：以前退回上一頁後固定等 0.32 秒就開成功頁；手機慢的時候退回的訊號晚到，會把剛開的成功頁一起關掉，人停在 SHOP、以為沒買到。
       → 等真的退完才開；1.5 秒保底，保底以後才到的那一次退回不關頁（S.landLate）。 */
    closeAll(); clearTimeout(ovT);
    var did = false, once = function (e) { if (did || e && e.tkSelf) return; did = true; window.removeEventListener("popstate", once); S.landLate = !e; setTimeout(go, 0); };
    window.addEventListener("popstate", once); setTimeout(function () { once(null); }, 1500);
    try { history.go(-(hiN || nL)); } catch (x) { once(null); }   /* hiN：連視窗自己佔的那幾筆一起退，下面不會多按一次才有反應 */
  }
  function sumLand(d) { var owner = S.session, version = n14Reads.account; d.tries = 0; ecpgBannerOff(); landOn(function () { if (d.kind === "ticket" && is14(d.evId) && !C.demo && (!n14Account(owner, version) || !n14CurrentSession() || d.no !== (lastOrder(d.evId) || {}).no)) return n14ReturnToWallet(); S.sum = d; openLayer("bought"); sumWatch();
      var hh = document.getElementById("tk-sum-h");
      if (d.n14Ids && d.n14Ids.length && d.n14OrderNo && d.n14OrderNo === d.no && window.n14Seal && !d.n14Opened) {
        d.n14Opened = true; window.n14Seal.reveal(hh);
      }
      if (hh) try { hh.focus({ preventScroll: true }); } catch (e) {} }, !!(d.n14Ids && d.n14Ids.length && d.n14OrderNo && d.n14OrderNo === d.no)); }
  function sumCanBuy(d) { var ev = eventById(d.evId) || buyEvent(d.evId); return !!(ev && ev.onSale && ev.productKey && (ev.left == null || ev.left > 0)) && !(is14(d.evId) && o14Full(ev)); }   // B638T：已經買滿 5 張就不放「再買一張」
  function sumGo(where) {
    var d = S.sum; if (!d) return;
    var first = where === "t" ? sumNew(d)[0] : null;
    if (where === "t" && d.n14Ids) {
      var list = sumNew(d).filter(function (t) { return v2ok(t, v2Ev(t)); });
      first = list[Math.max(0, Math.min(Number(d.ti) || 0, list.length - 1))];
    }
    if (where === "m" && S.justBoughtM) S.justBoughtM.at = Date.now(); else if (where === "m" && sumRec(d)) S.justBoughtM = { no: d.no, at: Date.now(), evId: d.evId };
    landOn(function () { if (where === "m") openLayer("wallet", { merch: true }); else if (first) openLayer("pass", { sel: first.id }); else { S.tab = "up"; openLayer("wallet"); } });
  }
  function sumRecap(evId) {   // 等票畫面：這筆買了什麼（只用下單時記的，後台確認付款後才顯示）
    var lo = sumOrder(evId), en = sxEN(); if (!lo) return "";
    var ev = eventById(evId) || buyEvent(evId) || {}, parts = [(en ? "Entry ticket × " : "入場票 ") + (Number(lo.tq) || 1) + (en ? "" : " 張")];
    if (lo.mc) { var mi = mInfo(evId), rr = mi ? mResolve(mi, lo.mc) : null; parts.push((rr ? rr.label : (en ? "Merch" : "周邊")) + " × " + (Number(lo.mq) || 1)); }
    return '<div class="tk-sum-recap"><b>' + esc(ev.name || "CHANCE") + '</b><span>' + esc(parts.join("＋")) + '</span></div>';
  }
  function purchaseDone(evId, kind, added, before) {
    var fresh = loadMine(true).then(function () { S.layers.forEach(renderLayer); render(); });
    var ev = buyEvent(evId) || {};
    if (kind === "pp") { hap([20, 40, 20]); sheet('<div class="tk-big"><div class="ic ok">✓</div><div class="tk-eyebrow">PhotoPass</div><h3>PhotoPass 已開通</h3><div class="tk-hint">' + esc(ev.name || "") + '<br>活動後照片整理好會出現在我的票 → 過往 → 這場票根裡。</div></div>' + a2hsHint() + '<button class="tk-btn p" data-sact="close">好</button>'); return; }
    var mineEv = ticketsFor(evId), want = S.buy && S.buy.evId === evId ? S.buy.tier : null;
    if (mineEv.length) {   // B418T：票進來了 → 購買成功摘要，停在這裡等使用者自己按（底下不墊別的頁，返回就回 SHOP）
      closeSheet(); S.done = null;
      var sd = sumTicketData(evId, added, before || 0), land = function () { sumLand(sd); };
      if (sd.mc) mEnsure(evId);
      fresh.then(land, land);
      return;
    }
    if (want) { closeSheet(); S.done = { evId: evId, ticketId: null }; openLayer("done"); return; }
    var t = ticketsFor(evId)[0];
    sheet('<div class="tk-big"><div class="ic ok">✓</div><div class="tk-eyebrow">My tickets</div><h3>你的票已收進「我的票」</h3><div class="tk-hint">' + esc(ev.name || "CHANCE") + (t && t.tierName ? '　' + esc(t.tierName) : "") + '<br>入場 QR 在「我的票」裡。</div></div>' +
      (t ? '<button class="tk-btn p" data-sact="see-ticket">看我的票</button><button class="tk-btn g" data-sact="give">轉給朋友</button>' : '') + a2hsHint() + '<button class="tk-btn g" data-sact="close">完成</button>');
  }
  function purchaseSlow(evId, kind) {
    if (kind !== "pp" && S.done && S.done.pending && S.done.evId === evId) { if (S.layers.indexOf("done") < 0) return; S.done.pending = "slow"; n14FollowOrder(S.done); if (is14(evId) && !S.done.orderNo && !(S.ost && S.ost.ticket === "failed")) { var d14 = S.done; setTimeout(function () { if (S.done === d14) doneAgain(true); }, 15000); } return openLayer("done"); }   // B359T（已經按返回離開就不再跳出來）
    var os = S.ost, btn = '<button class="tk-btn p" data-sact="repoll" data-ev="' + esc(evId) + '" data-kind="' + esc(kind) + '">重新確認</button><button class="tk-btn g" data-sact="close">關閉</button>';
    if (os && os.paid && os.ticket === "failed" && os.dup) return sheet('<div class="tk-big"><h3>這張票付了兩次</h3><div class="tk-hint">先付的那筆已經出票，請到「我的票」看。這一筆會全額退款，不用再付。</div></div><button class="tk-btn p" data-sact="close">知道了</button>');
    if (os && os.paid && os.ticket === "failed" && os.late) return sheet('<div class="tk-big"><div class="ic">⏳</div><div class="tk-eyebrow">Payment received late</div><h3>' + lateTx() + '</h3><div class="tk-hint">這筆付款會全額退款，請不要重複購買。主辦會盡快用 email 聯絡你。</div></div><button class="tk-btn g" data-sact="close">關閉</button>');   /* B363T */
    if (os && os.paid && os.ticket === "failed") return sheet('<div class="tk-big"><div class="ic">⏳</div><div class="tk-eyebrow">Payment confirmed</div><h3>付款已確認，票券還在處理</h3><div class="tk-hint">這筆付款已經確認，但出票延遲，主辦會盡快補發到「我的票」和你的信箱。請不要重新購買。</div></div>' + btn);   /* B357T：後台確認付款才這樣說 */
    if (os && os.paid) return sheet('<div class="tk-big"><div class="ic">⏳</div><div class="tk-eyebrow">Payment confirmed</div><h3>' + (kind === "pp" ? "付款已確認，PhotoPass 開通中" : "付款成功，票券準備中") + '</h3><div class="tk-hint">票券一進來就會出現在「我的票」。請按「重新確認」，不需要重新購買。</div></div>' + btn);
    sheet('<div class="tk-big"><div class="ic">⏳</div><h3>我們還在確認這筆付款。</h3><div class="tk-hint">如果你已經付款，請先不要重複購買，可稍後再查詢。</div><div class="tk-hint">也可以按「重新確認」查看最新狀態。</div></div><button class="tk-btn p" data-sact="repoll" data-ev="' + esc(evId) + '" data-kind="' + esc(kind) + '">重新確認</button><button class="tk-btn g" data-sact="close">關閉</button>');   /* B356T：沒確認付款前不說「付款已收到」、不說會寄信 */
  }
  /* B638T：「正在確認付款結果」自己會再查：每 15 秒、網路回來、回到 App 時；不用一直按 */
  function doneAgain(auto) {
    var d = S.done; if (!d || !d.evId || auto && (d.pending !== "slow" && d.pending !== "issued" || !is14(d.evId) || document.hidden || S.layers[S.layers.length - 1] !== "done" || S.ost && S.ost.ticket === "failed")) return;
    if (d.orderNo) {
      if (d.pending === "declined" || d.pending === "check" || auto && d.pending !== "slow" && d.pending !== "issued") return;
      if ((lastOrder(d.evId) || {}).no !== d.orderNo) return n14ReturnToWallet();
    }
    if (is14(d.evId)) { d.pending = "check"; renderLayer("done"); }
    awaitPurchase(d.evId, d.kind || "meet", d.sent);
  }
  window.addEventListener("online", function () { doneAgain(true); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) doneAgain(true); });
  /* B638T（票務線查到，會真的付兩次錢）：按「確認付款」時記下這一筆（tk:unseen），真的看到購票成功、票在「我的票」、或看到退款說明才刪掉。
     沒刪之前再買，後台先查這一筆，已經付好就直接帶去看票 */
  function unGet(em) {
    try {
      var u = JSON.parse(lsGet("tk:unseen") || "null");
      if (!u || !u.no || em && n14Identity(u.email) !== n14Identity(em)) return null;
      if (Date.now() - (u.t || 0) < 72e5) return u;
      // For an unresolved 0214 payment keep prev + unseen for a server check even after a long absence.
      if (u.evId && is14(u.evId) && typeof u.no === "string" && u.no.trim() && u.email && u.t > 0)
        return u;  // Time alone never turns an unresolved authorization into a retry.
    } catch (e) {}
    return null;
  }
  function n14ViewedOrder(pin, status) {
    return n14Purchased(pin, status, n14BeforeBatch(pin,pin.evId), true).length > 0;
  }
  /* The older service confirms payment and issuance but does not return
     ticketIds. Never pick an admission code from timestamps, URL flags or
     the number of passes. The buyer can review their wallet individually.
     This in-memory check only permits a local acknowledgement after viewing
     the entire group. It cannot create, redeem or tie a ticket to an order. */
  var n14ReceiptReview = null;
  // A completed transfer is part of a buyer's delivery history. Never recover
  // a barcode here. A prior complete batch and the live outgoing list must agree.
  function n14ReviewTransfers(pin, qty, before, stamp, rows) {
    if (!Array.isArray(S.out) || !S.out.length || !Array.isArray(S.tickets)) return null;
    var u = n14Pending(pin.evId), saved = u && u.review14;
    if (!u || !u.confirmed || u.no !== pin.no || !saved || saved.tier !== pin.tier ||
        !saved.stamp || (rows.length && saved.stamp !== stamp) ||
        !Array.isArray(saved.rows) || saved.rows.length !== qty) return null;
    var sent = [], known = new Set();
    for (var i = 0; i < qty; i++) {
      var prior = saved.rows[i];
      if (!Array.isArray(prior) || prior.length !== 5 || typeof prior[0] !== "string" || !prior[0] ||
          known.has(prior[0]) || before.indexOf(prior[0]) >= 0 || prior[3] !== i + 1 ||
          n14Count(prior[4]) * qty !== n14Count(pin.amt)) return null;
      known.add(prior[0]);
      var live = rows.find(function (r) { return r[3] === i + 1; });
      if (live) {
        if (JSON.stringify(live) !== JSON.stringify(prior)) return null;
        continue;
      }
      if (S.tickets.some(function (t) { return t.id === prior[0]; })) return null;
      var matches = S.out.filter(function (t) { return t && t.id === prior[0]; });
      var left = matches.length === 1 && matches[0];
      if (!left || left.eventId !== pin.evId || left.tier && left.tier !== pin.tier ||
          left.transferPending || left.expired || left.refunded || left.voided ||
          left.status && left.status !== "transferred" ||
          left.orderNo && left.orderNo !== pin.no || left.tradeNo && left.tradeNo !== pin.no) return null;
      sent.push(prior[0]);
    }
    if (!sent.length || sent.length + rows.length !== qty) return null;
    return { ids:rows.map(function (r) { return r[0]; }), sent:sent.length,
      signature:JSON.stringify([saved.stamp,saved.rows,sent]) };
  }
  function n14RememberReview(pin, group) {
    if (!group.snapshot) return;
    var u = n14Pending(pin.evId);
    if (!u || !u.confirmed || u.no !== pin.no || u.review14) return;
    // Only ticket IDs and batch metadata. No codes or recipient information.
    lsSet("tk:unseen", JSON.stringify(Object.assign({}, u, { review14:group.snapshot })));
  }
  function n14UnlinkedGroup(pin, status) {
    if (!status || status.paid !== true || status.ticket !== "issued" || status.dup || status.late ||
        status.ticketIds != null || !n14SameOrder(pin) || !pin.tier || S.stale) return null;
    var before = n14BeforeBatch(pin,pin.evId), qty = Number(pin.tq);
    if (!before || !Number.isSafeInteger(qty) || qty < 1 || qty > 5 ||
        !Number.isFinite(pin.t) || pin.t <= 0 || pin.t > Date.now() + 60000) return null;
    var group = ticketsFor(pin.evId).filter(function (t) {
      return t.tier === pin.tier && before.indexOf(t.id) < 0 && t.buy !== null && !(t.buy && t.buy.given);
    });
    if (group.length > qty) return null;
    var parts = new Set(), keys = new Set(), stamp;
    for (var i = 0; i < group.length; i++) {
      var t = group[i], b = t.buy, a = t.agree && t.agree.at;
      // No order identifier here. Reject incompatible tickets, never infer a link
      // from a matching price or clock. Leave the ticket itself accessible.
      var issued = Date.parse(t.issuedAt), unit = b && n14Count(b.price);
      // Issuance is on the server clock. The snapshot and current time are on
      // the phone. This tolerance only offers a manual review, never an order
      // link, a receipt QR, a retry, or a longer reservation.
      // Prefer the event clock already sampled by the sale countdown.
      // On old/offline sessions there may be no server sample.
      var synced = typeof clkRtt === "number" && clkRtt >= 0 && clkRtt < 10000 &&
        typeof clkOff === "number" && Number.isFinite(clkOff) && Math.abs(clkOff) <= 1800000;
      var clockMargin = synced ? 60000 : 5 * 60000;
      if (synced) issued -= clkOff;
      if (!Number.isFinite(issued) || issued < pin.n14Batch.at - clockMargin || issued > Date.now() + clockMargin ||
          issued - pin.n14Batch.at >= 6 * 3600e3 ||
          !unit || unit * qty !== n14Count(pin.amt) || !a || !t.id || !n14HasCode(t) || t.status !== "valid" || t.expired || t.transferPending || t._out ||
          t.orderNo || t.tradeNo || b.orderNo || b.tradeNo || Number(b.of) !== qty ||
          !Number.isInteger(Number(b.n)) || b.n < 1 || b.n > qty || (i && a !== stamp)) return null;
      stamp = a; parts.add(Number(b.n)); keys.add(t.id);
    }
    if (parts.size !== group.length || keys.size !== group.length || new Set(group.map(function (t) { return t.qr.trim(); })).size !== group.length) return null;
    var rows = group.map(function (t) { return [t.id,t.ver,t.issuedAt,Number(t.buy.n),t.buy.price]; }).sort(function (x,y) { return x[3]-y[3]; });
    if (rows.length < qty) return n14ReviewTransfers(pin,qty,before,stamp,rows);
    return { ids:Array.from(keys), sent:0, signature:JSON.stringify([stamp,rows]),
      snapshot:{ tier:pin.tier, stamp:stamp, rows:rows } };
  }
  function n14ReviewFor(pin, status) {
    var g = n14UnlinkedGroup(pin,status);
    if (!g || !n14ReceiptReview || n14ReceiptReview.no !== pin.no || n14ReceiptReview.account !== n14Reads.account || n14ReceiptReview.signature !== g.signature) return null;
    return n14ReceiptReview;
  }
  function n14RecordReview(pin, status, selected, view) {
    var g = n14UnlinkedGroup(pin,status);
    if (!g || !n14CurrentSession()) return;
    n14RememberReview(pin,g);
    var note = n14ReviewFor(pin,status);
    if (!note) note = n14ReceiptReview = { no:pin.no, account:n14Reads.account, signature:g.signature, sent:g.sent, seen:new Set(), status:{paid:true, ticket:"issued"} };
    if (!selected || g.ids.indexOf(selected) < 0) return;
    if (view) {
      var ticket = ticketsFor(pin.evId).find(function (t) { return t.id === selected; });
      if (ticket && view.account === n14Reads.account && view.id === selected &&
          ticket.ver === view.ver && ticket.qr === view.qr) note.seen.add(selected);
      return;
    }
    if (selected !== S.sel || S.layers[S.layers.length-1] !== "pass") return;
    var c = document.querySelector('.tk-layer[data-layer="pass"] .aw-pass canvas[data-v2]');
    if (c && c.offsetWidth && c.getAttribute("data-v2") === selected) note.seen.add(selected);
  }
  function n14ConfirmReceived(button, panel) {
    function visible() {
      if (!panel) return S.layers[S.layers.length-1] === "wallet";
      return !S.layers.length && sheetRevision === panel && ovTop() === sheetEl &&
        button.isConnected && sheetEl.contains(button) && !!document.querySelector("#screen-merch.active");
    }
    var d = n14WalletDelivery(), note = d && n14ReceiptReview && n14ReviewFor(d.pin,n14ReceiptReview.status);
    if (!note || note.busy || !button || !button.isConnected || !d.u.confirmed ||
        note.seen.size + note.sent !== Number(d.pin.tq) || !visible()) return;
    note.busy = true; button.disabled = true;
    function active() {
      var current = n14WalletDelivery();
      return current && current.pin.no === d.pin.no && n14ReceiptReview === note && note.account === n14Reads.account &&
        !document.hidden && visible() && n14CurrentSession();
    }
    function failed() {
      if (active()) {
        toast(o14L("暫時無法核對，請更新進度。請勿再付。","Can’t verify this yet. Refresh the status. Do not pay again."));
        if (panel) { closeSheet(); S.tab = "up"; openLayer("wallet"); } else renderLayer("wallet");
      }
    }
    Promise.all([orderStatus(d.pin.evId,5000),loadMine(true,true)]).then(function (result) {
      if (!active()) return;
      var os = result[0];
      if (result[1] !== true || S.stale || !os || !n14AcceptStatus(os,d.pin) ||
          !(n14ViewedOrder(d.pin,os) || n14ReviewFor(d.pin,os) === note)) return failed();
      n14ClearSent(d.pin.no); n14ReceiptReview = null;
      if (panel) {
        closeSheet(); render(); toast(o14L("已核對票券，入場時請出示 QR。","Tickets confirmed. Show your QR at entry."));
      } else renderLayer("wallet");
      if (o14On()) { S.buy.tOk = false; o14Sync(true); }
    },failed).then(function () { note.busy = false; if (button.isConnected) button.disabled = false; });
  }
  var unT = 0, unTop = "";
  function unLook() {   // 停在看得到結果的頁面 1 秒以上才算看到
    var u = myEmail() && unGet(myEmail()), top = S.layers[S.layers.length - 1]; if (!u || C.demo || unT && unTop === top && top !== "pass" || !/^(bought|wallet|pass|done)$/.test(top || "")) return;
    var selected = top === "pass" ? S.sel : null;
    clearTimeout(unT); unTop = top; unT = setTimeout(function () {   /* 確認頁還在數的時候換成成功頁：重新數，不然成功頁永遠不算看到，再買一張會被擋 */
      unT = 0; var same = function () { return !document.hidden && S.layers[S.layers.length - 1] === top; }, drop = function () { if ((unGet() || {}).no === u.no) lsSet("tk:unseen", null); };
      if (!same()) return; if (top === "bought") { if (S.sum && S.sum.evId === u.evId && S.sum.no === u.no) drop(); return; }
      if (is14(u.evId)) {
        var pin = lastOrder(u.evId);
        if (!pin || pin.no !== u.no || !n14CurrentSession() || !n14SameOrder(pin)) return;
        // A slow status response may arrive just after the buyer goes Back.
        // Keep this observation only in memory for the lifetime of the request.
        var canvas = selected && S.sel === selected && !S.stale &&
          document.querySelector('.tk-layer[data-layer="pass"] .aw-pass canvas[data-v2]');
        var seen = canvas && canvas.offsetWidth && canvas.getAttribute("data-v2") === selected &&
          ticketsFor(u.evId).find(function (t) { return t.id === selected; });
        var view = seen && { id:seen.id, ver:seen.ver, qr:seen.qr, account:n14Reads.account };
        var page = view && layerEl("pass");
        if (page) page.__seenPass = selected;
        orderStatus(u.evId).then(function (o) {
          var wallet = view && !document.hidden && !S.walletMerch && S.layers[S.layers.length-1] === "wallet";
          var shop = page && page.__backToShop && !document.hidden && !S.layers.length;
          if ((!same() && !wallet && !shop) || !o || !o.paid || !n14CurrentSession() || !n14SameOrder(pin) ||
              (unGet(myEmail()) || {}).no !== pin.no) return;
          /* 付款成功不等於 QR 到齊。只在已交代退款或整筆票都能核對後解除待查。 */
          var given = o.ticket === "issued" && !o.dup && !o.late;
          if (given && !S.stale && view && view.account === n14Reads.account) {
            n14Paid(pin.no);
            n14RecordReview(pin,o,selected,view);
            if (wallet && n14ReviewFor(pin,o)) renderLayer("wallet");
            if (shop) n14QuickReview(page);
          }
          if (top === "done" ? S.done && S.done.orderNo === u.no && o.ticket === "failed" && (o.dup || o.late) :
              given && !S.stale && n14ViewedOrder(pin, o)) {
            drop(); if (top === "wallet" && !S.walletMerch) renderLayer("wallet");
            if (o14On()) { S.buy.tOk = false; o14Sync(true); }
          }
        });
        return;
      }
      apiT("/ticket/order", { no: u.no, email: u.email }).then(function (j) { var o = j && j.ok && j.order; if (o && o.paid && same() && (top === "done" ? o.ticket === "failed" && (o.dup || o.late) : o.ticket === "issued" && ticketsFor(u.evId).length)) drop(); }).catch(function () {});
    }, 1200);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) unLook(); });
  function a2hsHint() {
    var ios = /iPhone|iPad/.test(navigator.userAgent);
    if (sxEN()) return '<div class="tk-a2hs">📲 <b>Add to Home Screen</b> to open your ticket in one tap on the day' + (ios ? ': tap <b>Share</b> → <b>Add to Home Screen</b>' : '') + '</div>';   /* B565T：英文 */
    return '<div class="tk-a2hs">📲 <b>加到主畫面</b>，活動當天一點就開票' + (ios ? '：點下方 <b>分享</b> → <b>加入主畫面</b>' : '') + '</div>';
  }

  /* ---------- 轉讓（我給別人） ---------- */
  var sheetEl, sheetRevision = 0;
  /* B563T：「剛剛的付款完成了嗎？」那張窗沒按任何一個按鈕就被關掉（點旁邊、按返回、被別張窗換掉）→ 把「正在問付款」的記號清掉。
     以前記號會一直留著，這一頁之後回到 App 都不會再問付款結果 */
  function payAskOff() { if (S.payAsk && S.payAsk === sheetRevision && S.paying) S.paying = null; S.payAsk = 0; }
  function sheet(html) {
    payAskOff(); sheetRevision++;
    if (!sheetEl) { sheetEl = document.createElement("div"); sheetEl.className = "tk-sheet"; sheetEl.addEventListener("click", function (e) { if (e.target === sheetEl && !sheetEl.querySelector("#tk-re2:not([hidden])")) closeSheet(); }); document.body.appendChild(sheetEl); }
    n14SheetStart(sheetEl);
    sheetEl.innerHTML = '<div class="tk-box">' + html + '</div>'; sheetEl.classList.add("show"); n14SheetReady(sheetEl);
    sheetEl.querySelectorAll("[data-sact]").forEach(function (b) { b.addEventListener("click", function () { sheetAct2(b.getAttribute("data-sact"), b); }); });
    ovPush();
  }
  function closeSheet() { payAskOff(); sheetRevision++; if (sheetEl && sheetEl.classList.contains("show")) { n14LeaveGift(); sheetEl.classList.remove("show"); n14RestoreFocus(sheetEl); ovTidy(); } stopPoll(); stopScan(); document.documentElement.classList.remove("tk-resume"); }
  function n14SendLabel(t) {
    if (!t || !is14(t.eventId)) return "";
    return '<div class="n14-transfer-label"><b>' + esc(r14Tn(t.tier,t.tierName)) +
      '</b><span>' + o14L("票號 ", "Ticket no. ") + '<bdi>' + esc(t.id) + '</bdi></span></div>';
  }
  function n14CanSend(t,owner) {
    return !!(t && S.session && owner === S.session && n14CurrentSession() &&
      t.id === S.sel && isLive(t) && !t.transferPending && t.canTransfer !== false && !t._out);
  }
  // Keep the invitation in memory only for the life of this page. On
  // return, ask the server about expiry/revocation and require consent anew.
  var n14Invitation = null;
  function n14HideGift() {
    var prev = n14Invitation; n14Invitation = null;
    if (prev) { clearTimeout(prev.timer); if (prev.banner) prev.banner.hide(); }
  }
  function n14LeaveGift() {
    if (!sheetEl || !sheetEl.querySelector(".a14") || !S.pendingTransfer || S.accBusy || !window.skyBanner) return;
    var until = Number(sheetEl.__until);
    if (until && until < Date.now()) return;
    var ticket = S.pendingTransfer, owner = S.session;
    S.accOk = false;
    n14HideGift();
    var saved = n14Invitation = {};
    function resume() {
      if (saved !== n14Invitation) return;
      n14HideGift();
      if (S.accBusy || S.pendingTransfer !== ticket || (owner && owner !== S.session)) return;
      handleIncoming(ticket.token,ticket.code);
    }
    var banner = saved.banner = window.skyBanner({id:"n14gift",icon:"info",ms:0,
      title:o14L("朋友送來的門票還沒收下","Ticket invitation pending"),
      body:o14L("點這裡繼續收票","Tap to return to your invitation"),onTap:resume});
    if (banner && banner.el) {
      banner.el.setAttribute("role","button"); banner.el.tabIndex=0;
      banner.el.onkeydown=function(e){ if ((e.key==="Enter" || e.key===" ") && !e.repeat) { e.preventDefault(); resume(); } };
    }
    saved.timer=setTimeout(function () {
      if (saved !== n14Invitation) return;
      n14HideGift();
      if (!S.accBusy && S.pendingTransfer === ticket) S.pendingTransfer=null;
    }, Math.min(600000,until ? Math.max(1,until-Date.now()) : 600000));
  }
  var n14Sending = null;
  function n14ShowTransferProgress(el) {
    if (!el || !n14Sending || n14Sending.owner !== S.session || n14Sending.id !== S.sel) return;
    var action = el.querySelector('[data-act="transfer"]');
    if (!action || action.hasAttribute("data-n14-transfer-busy")) return;
    action.setAttribute("data-n14-transfer-busy", "");
    action.setAttribute("aria-busy","true"); action.disabled = true;
    action.textContent = o14L("正在產生轉讓連結…","Creating transfer link…");
  }
  function startTransfer(id) {
    var before = ticketById(id), owner = S.session;
    var guarded = before && is14(before.eventId), job;
    if (guarded) {
      if (n14Sending || !n14CurrentSession()) return;
      n14Sending = job = { id:id, owner:owner };
      n14ShowTransferProgress(layerEl("pass"));
    }
    function current() { return !guarded || n14Sending === job && S.session === owner && n14CurrentSession(); }
    function end() {
      if (!guarded || n14Sending !== job) return;
      n14Sending = null;
      var page = layerEl("pass");
      if (page && page.querySelector("[data-n14-transfer-busy]") && S.session === owner && n14CurrentSession()) renderLayer("pass");
    }
    (guarded ? apiT : api)("/ticket/transfer/start", { session: S.session, ticketId: id }).then(function (j) {
      if (!current()) return;
      if (!j.ok) return toast(sxTr(j.message || (j.error === "expired" ? "開演後 2 小時不能轉讓了" : "現在不能轉讓")));   /* B563T：英文介面查字典（跟付款那幾個提示同一個寫法） */
      var tt0 = ticketById(id);
      if (before && is14(before.eventId) && (!tt0 || S.session !== owner || !n14CurrentSession() || !isLive(tt0))) return;
      S.transfer = { ticketId: id, evId: tt0 && tt0.eventId, token: j.token, code: j.code || "", exp: j.exp, url: location.origin + location.pathname + "?transfer=" + encodeURIComponent(j.token) }; trStore(id, S.transfer); hap(15);   /* B563T：記在手機裡，到期前再看都是同一個連結 */   // B409T（CÉON 11/03）：後台給的連結指向正式首頁（chance1228.com/），朋友用手機相機掃了會開到正式版、收不到測試票 → 一律用現在這一頁的網址
      if (!guarded || S.sel === id && S.layers[S.layers.length-1] === "pass" && !ovTop()) openTransferSheet();
      loadMine(true).then(render);
    }).catch(function () {
      if (!current()) return;
      if (!guarded) return toast(sxEN() ? "Can’t reach the server. Please try again." : "連不上伺服器");
      toast(o14L("未取得轉讓結果。請更新「我的票」確認狀態。","Transfer status unknown. Refresh My tickets first."));
      return loadMine(true,true).then(render);
    }).then(end,end);
  }
  function openTransferSheet() {
    var tr = S.transfer; if (!tr) return;
    var en = sxEN(), sh = !!navigator.share;   /* B638T：傳連結最快，放最上面，直接叫出手機的分享（LINE、訊息），不用複製再切過去貼；朋友在旁邊才掃 QR（手機相機就能掃，不用先找「加入票券」） */
    sheet('<h3>' + (en ? "Send this ticket" : "把票傳給朋友") + '</h3>' + n14SendLabel(ticketById(tr.ticketId)) + '<div class="tk-hint">' + (en ? "Send this link to your friend. They open it and accept. It works for 10 minutes. Once they accept, your QR stops working." : "把連結傳給朋友，他點開就能收票。連結 10 分鐘內有效，他收下後，你的 QR 才會失效。") + '</div>' +
      (sh ? '<button class="tk-btn p" data-sact="tr-share">' + (en ? "Send to a friend" : "傳給朋友") + '</button>' : '') + '<button class="tk-btn ' + (sh ? "g" : "p") + '" data-sact="copy">' + (en ? "Copy the link" : "複製轉讓連結") + '</button><div class="tk-count"><span>' + (en ? "Time left " : "剩下 ") + '</span><b id="tk-cd">10:00</b></div>' +
      '<div class="tk-hint tk-trn">' + (en ? "Friend next to you? They can scan this with their phone camera." : "朋友在旁邊？請他用手機相機掃這個。") + '</div><div class="tk-qrwrap"><div class="tk-qrbox"><canvas id="tk-trqr" width="220" height="220" style="width:184px!important;height:184px!important"></canvas></div></div>' +
      (tr.code ? '<div class="tk-codebox"><span>' + (en ? "Transfer code" : "轉讓代碼") + '</span><b>' + esc(tr.code.slice(0, 3)) + ' ' + esc(tr.code.slice(3)) + '</b></div>' : '') +
      '<div class="tk-acts"><button class="tk-btn g" data-sact="cancel">' + (en ? "Cancel transfer" : "取消轉讓") + '</button><button class="tk-btn g" data-sact="close">' + (en ? "Close" : "關閉") + '</button></div><div class="tk-hint">' + (en ? "The link still works after you close this." : "關閉後，連結還是有效。") + '</div>');
    drawQR($("#tk-trqr"), tr.url, 220); countdown(); startPoll();
  }
  function countdown() {
    clearInterval(S.cdTimer);
    S.cdTimer = setInterval(function () {
      var el = $("#tk-cd"); if (!el || !S.transfer) return clearInterval(S.cdTimer);
      var r = Math.max(0, Math.ceil((S.transfer.exp - Date.now()) / 1000));
      el.textContent = ("0" + Math.floor(r / 60)).slice(-2) + ":" + ("0" + r % 60).slice(-2);
      if (!r) { clearInterval(S.cdTimer); trOver(); }
    }, 500);
  }
  function trOver() {   /* B638T：連結到期，朋友還沒收 → 直接講票還在，按一下再產生一個。先問一次後台，朋友剛好在最後一秒收下就不會說錯 */
    var tr = S.transfer; if (!tr) return;
    loadMine(true).then(function () {
      if (S.transfer !== tr || !$("#tk-cd") || !S.session || S.stale || !ticketById(tr.ticketId)) return;
      var en = sxEN(); stopPoll(); S.transfer = null; trStore(tr.ticketId, null); S.trOld = tr.ticketId; render();
      sheet('<h3>' + (en ? "The link has expired" : "連結過期了") + '</h3><div class="tk-hint">' + (en ? "Your friend has not accepted the ticket. It is still yours, and your QR still works." : "朋友還沒收下。票還是你的，QR 照樣能用。") + '</div><button class="tk-btn p" data-sact="tr-again">' + (en ? "Create a new link" : "再產生一個連結") + '</button><button class="tk-btn g" data-sact="close">' + (en ? "Not now" : "先不用") + '</button>');
    }).catch(function () {});
  }
  function startPoll() {
    stopPoll();
    S.pollTimer = setInterval(function () {
      if (!S.transfer) return stopPoll();
      loadMine(true).then(function () {
        if (!S.transfer || !S.session || S.stale) return;   /* B563T：這一輪沒問到（連不上、登入過期、剛按了取消）→ 不能當成「朋友收下了」 */
        var still = S.tickets.some(function (t) { return t.id === S.transfer.ticketId; });
        if (!still) { var id = S.transfer.ticketId, tev = S.transfer.evId; S.transfer = null; trStore(id, null); stopPoll(); hap([20, 40, 20]);
          /* B414T（CÉON 11/03）：轉出去之後，票券頁不要停在「找不到這張票」→ 換到同一場下一張還能用的票；沒有了就顯示這張的「已轉讓」灰卡；都沒有就回上一頁 */
          if (S.layers.indexOf("pass") >= 0 && S.sel === id) { var nx = tev ? ticketsFor(tev)[0] : null, oo = outFor(tev).filter(function (x) { return x.id === id; })[0]; if (nx) S.sel = nx.id; else if (!oo) setTimeout(back, 50); renderLayer("pass"); } sheet('<div class="tk-big"><div class="ic ok">✓</div><div class="tk-eyebrow">Transfer complete</div><h3>票已經是朋友的了</h3><div class="tk-hint">' + esc(id) + ' 已轉出，你這邊的 QR 已失效。</div></div><button class="tk-btn p" data-sact="close">好</button>'); render(); }
      });
    }, C.pollMs);
  }
  function stopPoll() { clearInterval(S.pollTimer); S.pollTimer = null; }
  function cancelTransfer(id, btn) {
    /* B563T：以前不管後台回什麼都說「已取消轉讓」，連不上時則完全沒反應。現在：真的取消了才說；朋友已經收下就照實說；連不上就說還沒取消。送出中按鈕先鎖住，不會連送 */
    if (S.trCancel) return; S.trCancel = true; if (btn) btn.disabled = true;
    var en = sxEN(), done = function () { S.trCancel = false; if (btn) btn.disabled = false; }, forget = function () { trStore(id, null); if (S.transfer && S.transfer.ticketId === id) S.transfer = null; closeSheet(); refresh(true); };
    api("/ticket/transfer/cancel", { session: S.session, ticketId: id }).then(function (j) {
      done();
      if (j && j.ok) { forget(); toast(en ? "Transfer cancelled" : "已取消轉讓"); return; }
      if (j && j.error === "not_owner") { forget(); toast(en ? "Your friend has already accepted this ticket, so it can’t be cancelled." : "朋友已經收下這張票了，不能取消。"); return; }
      toast(en ? "The transfer was not cancelled. Please try again." : "沒有取消成功，請再試一次。");
    }).catch(function () { done(); toast(en ? "Can’t reach the server. The transfer is not cancelled yet. Please try again." : "連不上伺服器，還沒取消，請再試一次。"); });
  }
  function sheetAct(a, el) {
    if (a === "close" || a === "gift-later") return closeSheet();
    if (a === "cancel") return S.transfer && cancelTransfer(S.transfer.ticketId, el);
    if (a === "tr-again") { closeSheet(); return S.trOld && startTransfer(S.trOld); }
    if (a === "tr-share") {
      var t1 = S.transfer, k1 = t1 && ticketById(t1.ticketId) || {}, v1 = k1.event || eventById(k1.eventId) || {}, e1 = sxEN(), n1 = is14(k1.eventId) ? r14Tn(k1.tier, k1.tierName) : k1.tierName || ""; if (!t1) return;
      navigator.share({ text: e1 ? "A ticket for you: " + sxTr(v1.name || "CHANCE") + (n1 ? " (" + sxTr(n1) + ")" : "") + ". Open the link to accept it by " + hm(t1.exp) + " Taipei time." : "送你一張票：" + (v1.name || "CHANCE") + (n1 ? "（" + n1 + "）" : "") + "。點開連結就能收下，請在台北時間 " + hm(t1.exp) + " 前收。", url: t1.url }).catch(function () {}); return;
    }
    if (a === "copy") { var u = S.transfer && S.transfer.url; if (!u) return; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast(sxEN() ? "Link copied" : "已複製連結"); }).catch(function () { toast(sxEN() ? "Press and hold the link above to copy it" : "長按上面的連結可以複製"); }); }
    if (a === "accept") return acceptIncoming(S.pendingTransfer);
    if (a === "add") return addSheet();
    if (a === "add-cam") return addSheet("cam");
    if (a === "add-code") return addSheet("code");
    if (a === "add-go") return addGo();
    if (a === "buy-pp") { var evp = S.sel && ticketById(S.sel); closeSheet(); if (evp) buy(evp.eventId, "pp"); return; }
    if (a === "tomerch") { closeSheet(); var nb = $(C.merchNavSel); if (nb) nb.click(); refresh(true); }
  }

  /* ---------- 轉讓（別人給我）?transfer=TOKEN ---------- */
  function loginPartHTML(label, hint) {
    return '<div class="tk-hint" style="margin-top:14px">' + (hint || "先用 email 登入（沒買過專輯也可以）：") + '</div><input class="tk-in" id="tk-em2" aria-label="Email" aria-describedby="tk-lmsg2" autocapitalize="none" spellcheck="false" type="email" inputmode="email" autocomplete="email" enterkeyhint="send" placeholder="你的 email" value="' + esc(lsGet(K.email) || "") + '"><div id="tk-otp2wrap" style="display:none"><input class="tk-in" id="tk-otp2" aria-label="' + o14L("6 位數驗證碼", "6-digit code") + '" aria-describedby="tk-lmsg2" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" enterkeyhint="go" maxlength="96" placeholder="6 位數驗證碼"></div><div class="tk-msg" id="tk-lmsg2" role="status"></div><button class="tk-btn p" id="tk-send2" data-sact="otp2">寄驗證碼給我</button><button class="tk-btn p" id="tk-login2" data-sact="login2" style="display:none">' + esc(label || "登入") + '</button>' + otpReHTML("tk-re2");
  }
  // token（掃連結）或 code（6 碼）都走這裡
  function handleIncoming(token, code) {
    n14HideGift(); stopScan();
    S.pendingTransfer = token ? { token: token } : { code: code };
    try { if (token) history.replaceState(null, "", location.pathname + (C.demo ? "?tkdemo=1" : "")); } catch (e) {}
    var incoming = S.pendingTransfer;
    api("/ticket/transfer/peek?" + (token ? "token=" + encodeURIComponent(token) : "code=" + encodeURIComponent(code))).then(function (j) {
      if (S.pendingTransfer !== incoming) return;
      if (!j.ok) { S.pendingTransfer = null; return sheet('<div class="tk-big"><div class="ic">✕</div><h3>' + (token ? "這個轉讓連結已失效" : "代碼不對或已過期") + '</h3><div class="tk-hint">請對方重新產生一次（每次只有 10 分鐘）。</div></div><button class="tk-btn p" data-sact="' + (token ? "close" : "add") + '">' + (token ? "好" : "再試一次") + '</button>'); }
      if (j.token) incoming = S.pendingTransfer = { token: j.token };
      var ev = j.event || {};
      S.accEv = ev.id; S.accOk = false;
      ensureSession().then(function (ok) {
        if (incoming !== S.pendingTransfer) return;
        if (is14(ev.id)) {
          if (document.documentElement.hasAttribute("data-n14-gift-intro")) {
            window.addEventListener("n14-gift-ready",function () {
              if (incoming === S.pendingTransfer) handleIncoming(incoming.token,incoming.code);
            },{once:true});
            return;
          }
          return a14Sheet(j,ok);
        }
        var loginPart = '<div id="tk-accarea">' + (ok ? '<button class="tk-btn p" data-sact="accept">接受這張票</button>' : loginPartHTML("登入並接受")) + '</div>';
        sheet('<div class="tk-big"><div class="ic">↘</div><div class="tk-eyebrow">Incoming pass</div><h3>有人要把票給你</h3><div class="tk-hint">' + esc(j.from) + ' 要把「' + esc(ev.name || "CHANCE") + '」的票轉給你。<br>' + esc(fmt(ev.startAt)) + ' · ' + esc(ev.venue || "") + (j.seatName ? '<br>' + (sxEN() ? "Seat " : "座位 ") + '<b>' + esc(j.seatName) + '</b>' : '') + '</div></div>' + holderPartHTML() + loginPart + '<button class="tk-btn g" data-sact="close">先不要</button>');
        if (!ok) bindLogin2(function () { acceptIncoming(S.pendingTransfer); });
      });
    }).catch(function () { toast(sxEN() ? "Can’t reach the server. Please try again." : "連不上伺服器"); });
  }
  /* B567T（CÉON 11/14）：收票的人要填姓名＋手機（都必填）。現場斷網時，工作人員用姓名＋手機末 4 碼核對 */
  function holderPartHTML() {
    var me = meGet(), en = sxEN();
    return '<div class="tk-hint" style="margin-top:14px">' + (is14(S.accEv) ? o14L("你的姓名和手機，現場核對用。會存進你的帳號，下次登入自動帶出來。", "Your name and mobile number, for checks at the door. Saved to your account, so they fill in next time you sign in.") : en ? "Your name and mobile number (staff use them to check your ticket at the door if the network is down):" : "你的姓名和手機（現場網路不通時，工作人員用來核對）：") + '</div>' +
      '<input class="tk-in" id="tk-trn" type="text" autocomplete="name" enterkeyhint="next" maxlength="40" placeholder="' + (is14(S.accEv) ? o14L("真實姓名", "Real name") : en ? "Full name" : "姓名") + '" value="' + esc(me.name || "") + '">' +
      '<input class="tk-in" id="tk-trp" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="done" maxlength="20" placeholder="' + (en ? "Mobile number" : "手機號碼") + '" value="' + esc(me.phone || "") + '">' +
      '<div class="tk-msg" id="tk-trmsg"></div>';
  }
  function holderRead() {
    var n = $("#tk-trn"), ph = $("#tk-trp"), en = sxEN(), name = n ? n.value.trim().replace(/\s+/g, " ") : "", phone = ph ? ph.value.replace(/[^0-9+]/g, "") : "";
    if (n) n.classList.remove("err"); if (ph) ph.classList.remove("err");
    if (!name) { if (n) { n.classList.add("err"); n.focus(); } var np = phone.replace(/\D/g, "").length < 8; if (np && ph) ph.classList.add("err"); msg("#tk-trmsg", np ? (en ? "Please enter your name and mobile number" : "請填姓名和手機號碼") : en ? "Please enter your name" : "請填姓名"); return null; }
    if (phone.replace(/\D/g, "").length < 8) { if (ph) { ph.classList.add("err"); ph.focus(); } msg("#tk-trmsg", en ? "Please enter your mobile number" : "請填手機號碼"); return null; }
    msg("#tk-trmsg", ""); meSet({ name: name, phone: phone });
    return { name: name, phone: phone };
  }
  function bindLogin2(onDone, owner) {   /* B473T：鍵盤的「前往／傳送」可以送出；打滿 6 碼自動登入。選位登入、開賣前登入、取票、收轉讓共用這一個；寄送、登入本體在 otpSend／otpLogin */
    var I = OTP_I.b, send = function () { otpSend(I); }, login = function () { otpLogin(I, function () { if (onDone) onDone(); }); }, o = otpOpen();
    $("#tk-send2").addEventListener("click", send);
    $("#tk-login2").addEventListener("click", login);
    $("#tk-em2").addEventListener("keydown", function (e) { if (e.key !== "Enter" || e.isComposing) return; e.preventDefault(); if ($("#tk-otp2wrap").style.display === "block") $("#tk-otp2").focus(); else send(); });
    $("#tk-otp2").addEventListener("keydown", function (e) { if (e.key !== "Enter") return; e.preventDefault(); login(); });
    $("#tk-otp2").addEventListener("input", function () { if (/^\d{6}$/.test((this.value || "").trim())) login(); });
    var resumeMail = lsGet(K.email);
    if (resumeMail && (!owner || n14Identity(resumeMail) === owner) && n14Waiting(resumeMail)) {
      $(I.em).value = resumeMail;
      otpStep(I, true, o14L("寄送中…", "Sending…"));
      otpSend(I, true);
    } else if (o && (!owner || n14Identity(o.em) === owner)) { $("#tk-em2").value = o.em; otpStep(I, true, otpSentTx(o.em)); }
  }
  function acceptIncoming(pt) {
    if (pt && !S.session && !S.accBusy && is14(S.accEv)) return a14Login(pt);
    if (!pt || !S.session || S.accBusy) return;   /* B563T：送出中再按不會送第二次（第二次的「已失效」會把「這張票是你的了」蓋掉） */
    var hd = holderRead(); if (hd && !a14Ok()) hd = null;   /* B567T：姓名、手機沒填好就不送；剛登入完沒填 → 把登入那塊換成「接受這張票」按鈕，填好再按 */
    if (!hd) { var ar = sheetEl && sheetEl.querySelector("#tk-accarea"); if (ar && !ar.querySelector('[data-sact="accept"]')) { ar.innerHTML = '<button class="tk-btn p" data-sact="accept">' + (is14(S.accEv) ? o14L("同意並收下這張票", "Agree and accept this ticket") : sxEN() ? "Accept this ticket" : "接受這張票") + '</button>'; var nb2 = ar.querySelector("button"); nb2.addEventListener("click", function () { sheetAct2("accept", nb2); }); } return; }
    S.accBusy = true; var ab = sheetEl && sheetEl.querySelector('[data-sact="accept"]'); if (ab) ab.disabled = true;
    var payload = { session: S.session, name: hd.name, phone: hd.phone }; if (is14(S.accEv)) payload.agree = { v: S.accV, lang: sxEN() ? "en" : "zh" }; if (pt.token) payload.token = pt.token; else payload.code = pt.code;
    api("/ticket/transfer/accept", payload).then(function (j) {
      var tkey = pt.token || pt.code, again = !j.ok && j.error === "self" && S.accDone === tkey;   /* B563T：同一筆這次已經收下過，後台說「本來就是你的」＝成功，照樣顯示成功 */
      S.accBusy = false; if (!j.ok && j.error === "no_session" && is14(S.accEv)) { clearSession(); return a14Login(pt); } S.pendingTransfer = null;
      if (!j.ok && !again) { var m = { frozen: "開演前 3 小時起停止轉讓", self: "這張票本來就是你的", transfer_expired: "轉讓已失效，請對方重新產生", transfer_invalid: "轉讓已被取消或已完成", expired: "這場已經結束了", code_wrong: "代碼不對或已過期", locked: "輸錯太多次，10 分鐘後再試" }[j.error] || j.message || "接受失敗";
        if (j.error === "need_name" || j.error === "need_phone") { S.pendingTransfer = pt; var ab3 = sheetEl && sheetEl.querySelector('[data-sact="accept"]'); if (ab3) ab3.disabled = false; return msg("#tk-trmsg", sxEN() ? (j.error === "need_name" ? "Please enter your name" : "Please enter your mobile number") : m); }   /* B567T：後台說姓名／手機沒填 → 留在原畫面 */
        return sheet('<div class="tk-big"><div class="ic">✕</div><h3>' + esc(m) + '</h3></div><button class="tk-btn p" data-sact="close">好</button>'); }
      S.accDone = tkey; hap([20, 40, 20]); if (is14(S.accEv)) whoSave(hd.name, hd.phone);
      sheet('<div class="tk-big"><div class="ic ok">✓</div><div class="tk-eyebrow">Transfer complete</div><h3>這張票是你的了</h3><div class="tk-hint">' + esc((j.ticket && j.ticket.id) || "") + '<br>入場時到 SHOP → 我的票 出示 QR。</div></div><button class="tk-btn p" data-sact="tomerch">看我的票</button>'); if (is14(S.accEv)) o14Light();
      refresh(true);
    }).catch(function () { S.accBusy = false; var ab2 = sheetEl && sheetEl.querySelector('[data-sact="accept"]'); if (ab2) ab2.disabled = false; toast(sxEN() ? "Can’t reach the server. Please try again." : "連不上伺服器"); });   /* B563T：沒送成功 → 按鈕放開，可以再按 */
  }

  /* ---------- ＋ 加入票券：相機掃朋友的轉讓 QR，或輸入 6 碼 ---------- */
  var scanOn = false, scanLoading = null;
  function loadScan() {
    if (window.TKScan) return Promise.resolve();
    if (scanLoading) return scanLoading;
    scanLoading = new Promise(function (res, rej) {
      var sc = document.createElement("script");
      var fail = function () { scanLoading = null; sc.remove(); rej(new Error("scan_unavailable")); };
      sc.src = C.base + C.scanFile;
      sc.onload = function () { if (window.TKScan) res(); else fail(); };
      sc.onerror = fail;
      document.head.appendChild(sc);
    });
    return scanLoading;
  }
  function addSheet(tab) {
    stopScan();
    S.addTab = tab || S.addTab || "cam";
    var cam = S.addTab === "cam";
    var h = '<div class="tk-eyebrow">Link a ticket</div><h3>加入票券</h3><div class="tk-hint">朋友要把票轉給你？掃他螢幕上的轉讓 QR，或輸入他給你的 6 位代碼。</div>' +
      '<div class="tk-tabs"><button class="' + (cam ? "on" : "") + '" data-sact="add-cam">📷 相機</button><button class="' + (!cam ? "on" : "") + '" data-sact="add-code">⌨️ 輸入代碼</button></div>';
    if (!S.session) h += loginPartHTML("登入") + '<button class="tk-btn g" data-sact="close">關閉</button>';
    else if (cam) h += '<div class="tk-cam"><video id="tk-cam" playsinline muted autoplay></video><div class="fr"></div><div class="tk-camtxt" id="tk-camtxt">正在開啟相機…</div></div><div class="tk-tiny" style="text-align:center;margin-top:8px;font-size:17px!important">' + o14L("對準朋友螢幕上的轉讓 QR", "Scan your friend’s transfer QR") + '</div><button class="tk-btn g" data-sact="close">關閉</button>';
    else h += '<form onsubmit="return false"><input class="tk-in tk-codein" id="tk-code" inputmode="latin" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="7" placeholder="例如 K7X 2M9"><div class="tk-msg" id="tk-cmsg"></div><button class="tk-btn p" data-sact="add-go">收下這張票</button></form><button class="tk-btn g" data-sact="close">關閉</button>';
    sheet(h);
    if (!S.session) { bindLogin2(function () { addSheet(S.addTab); }); return; }
    if (cam) startScan(); else { var inp = $("#tk-code"); if (inp) { inp.focus(); inp.addEventListener("input", function () { var v = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6); inp.value = v.length > 3 ? v.slice(0, 3) + " " + v.slice(3) : v; }); } }
  }
  function startScan() {
    var txt = $("#tk-camtxt"), v = $("#tk-cam"); if (!v) return;
    // iOS：getUserMedia 一定要在點擊當下同步呼叫，不能等 script 載完再叫（否則被判定不是使用者手勢而擋掉）→ 進票夾就先預載
    var go = function () {
      scanOn = true;
      window.TKScan.start(v, function (text) { if (!scanOn) return; onScanned(text); })
        .then(function () { if (txt) txt.textContent = ""; })
        .catch(function (e) { scanOn = false; if (txt) txt.textContent = (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) ? "相機權限被拒 → 改用「輸入代碼」，或到 iPhone 設定→Safari→相機 開權限" : "這台手機開不了相機，改用「輸入代碼」"; });
    };
    if (window.TKScan) return go();
    if (txt) txt.textContent = "載入相機…";
    loadScan().then(go).catch(function () { if (txt) txt.textContent = "相機元件載入失敗，改用「輸入代碼」"; });
  }
  function stopScan() { scanOn = false; try { window.TKScan && window.TKScan.stop(); } catch (e) {} }
  function onScanned(text) {
    var m = /[?&]transfer=([A-Za-z0-9]+)/.exec(text);
    if (m) { hap(20); return handleIncoming(m[1]); }
    if (/^CT1\./.test(text)) { hap(40); var t = $("#tk-camtxt"); if (t) t.textContent = "這是入場 QR，不是轉讓 QR"; return; }
    var c = String(text).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (/^[A-Z2-9]{6}$/.test(c)) { hap(20); return handleIncoming(null, c); }
    var t2 = $("#tk-camtxt"); if (t2) t2.textContent = "看不懂這個 QR";
  }
  function addGo() {
    var c = (($("#tk-code") || {}).value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length !== 6) return msg("#tk-cmsg", "代碼是 6 位（沒有 0 和 O、1 和 I）");
    handleIncoming(null, c);
  }
  function ppOwned(evId) { return S.photopass.indexOf(evId) >= 0; }
  function ppIncluded(evId) { return ticketsFor(evId).some(function (t) { return t.tier === "vvip" || t.tier === "vip"; }); }
  function photoQrSheet() {
    var t = ticketById(S.sel); if (!t) return;
    var ev = Object.assign({}, eventById(t.eventId) || {}, t.event || {});
    sheet('<div class="tk-eyebrow">PhotoPass</div><h3>拍照前，給攝影師拍這個</h3><div class="tk-hint">輪到你拍照時（合照或生日牆），先把這個畫面舉起來讓攝影師拍一張，照片才會對到你。' + (ppIncluded(t.eventId) ? '<br>你的合照成片活動後可在 App 免費下載。' : '') + '</div>' +
      '<div class="tk-qrwrap"><div class="tk-qrbox"><canvas id="tk-ppqr" width="220" height="220"></canvas></div></div><div class="tk-codebox"><span>票號</span><b style="font-size:22px">' + esc(t.id) + '</b></div>' +
      '<button class="tk-btn p" data-sact="close">好了</button>');
    drawQR($("#tk-ppqr"), "CP1." + t.id, 220);
  }

  /* ---------- toast ---------- */
  var toastEl, toastT;
  function toast(t) { if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "tk-toast"; document.body.appendChild(toastEl); } toastEl.textContent = sxTr(t); /* B565T：提示不在翻譯範圍內，英文介面在這裡查字典（中文照原字） */ toastEl.classList.add("in"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("in"); }, 2200); }

  /* ---------- 共用小工具 ---------- */
  var QR_LOCK_H = 0;   // 開場前幾小時才出現 QR（0 = 永遠顯示）。B352T：CÉON 10/30 確認購票成功後 App 立即顯示 QR（信裡也直接附 QR）
  function cssId(s) { return String(s).replace(/[^A-Za-z0-9]/g, "_"); }
  function maskEmail(e) { var p = String(e || "").split("@"); if (p.length < 2) return "—"; return p[0].slice(0, 3) + "••••@" + p[1]; }
  function tw(iso) { var d = new Date(typeof iso === "string" ? twParse(iso) : iso); if (isNaN(d)) return null; return new Date(d.getTime() + 8 * 3600e3); }
  function md(iso) { var t = tw(iso); return t ? (t.getUTCMonth() + 1) + "/" + t.getUTCDate() : ""; }
  function wk(iso) { var t = tw(iso); return t ? "星期" + "日一二三四五六"[t.getUTCDay()] : ""; }
  function hm(iso) { var t = tw(iso); return t ? ("0" + t.getUTCHours()).slice(-2) + ":" + ("0" + t.getUTCMinutes()).slice(-2) : ""; }
  function twParse(v) { if (!v) return NaN; var x = String(v); if (/T\d\d:\d\d(:\d\d)?$/.test(x)) x += "+08:00"; return Date.parse(x); }   // 沒寫時區的一律當台北時間
  function jget(k) { try { return JSON.parse(lsGet(k) || "null") || {}; } catch (e) { return {}; } }
  function startMs(ev) { var v = ev && ev.startAt ? Date.parse(ev.startAt) : NaN; return isNaN(v) ? null : v; }
  function closeMs(ev) { var s = startMs(ev); return s == null ? null : s + 2 * 3600e3; }
  function openMs(ev) { var s = startMs(ev); return s == null ? null : s - QR_LOCK_H * 3600e3; }
  var TK_TEST = /test\.html/.test(location.pathname) && /[?&]tktest=1/.test(location.search);   /* 只在 test.html 有效：購買後立刻看得到入場 QR 與拍照用 QR（測試用） */
  function qrUnlocked(ev) { if (!QR_LOCK_H || TK_TEST) return true; var o = openMs(ev); return o == null || Date.now() >= o; }
  function isEventDay(ev) { var s = startMs(ev); if (s == null) return false; var n = Date.now(); return n >= s - 24 * 3600e3 && n <= s + 2 * 3600e3; }
  function parts(ms) { ms = Math.max(0, ms); return { d: Math.floor(ms / 864e5), h: Math.floor(ms % 864e5 / 36e5), m: Math.floor(ms % 36e5 / 6e4) }; }
  function cdHTML(to, cls) { var p = parts(to - Date.now()); return '<div class="' + cls + '" data-cd="' + to + '"><div><b>' + p.d + '</b><span>天</span></div><div><b>' + p.h + '</b><span>時</span></div><div><b>' + p.m + '</b><span>分</span></div></div>'; }
  function evKind(ev) { if (is14(ev)) return { cls: "gold", lab: "CONCERT", dot: "" }; var n = String(ev && ev.name || ""); if (/生日/.test(n)) return { cls: "gold", lab: "BIRTHDAY", dot: "" }; if (/聽片|THE SKY/i.test(n)) return { cls: "pu", lab: "THE SKY", dot: "pu" }; return { cls: "gold", lab: "MEET", dot: "" }; }
  function refresh(force) {
    if (S.loading) return; S.loading = true; render();
    var seen = n14EvSig(), evs = loadEvents().then(function () { if (n14EvSig() !== seen) render(); evWatch(); });   // B454T：活動一回來就顯示，不等登入和我的票
    ensureSession().then(function () { return Promise.all([evs, loadMine(force)]); })
      .then(function () { S.loading = false; render(); });
  }
  /* B563T：開賣那一刻，已經開著 App 的人也要看到「可以買了」。以前活動資料只在開頁、切進 SHOP、登入時抓一次，
     開賣前就停在 SHOP 或購票頁的人會一直看到「尚未開賣」，要自己重開才會變。
     → 回到 App、打開購票頁、按「尚未開賣」那顆按鈕都重抓一次；有場次還沒開賣、而且人正看著 SHOP 首頁或購票頁時，每 8 秒問一次，開賣了或離開就停。
     資料真的有變才重畫；正在打字、或上面蓋著別頁（票夾、結帳…）就先不重畫，回到 SHOP／購票頁再補。 */
  var evPollT = 0, evDirty = false;
  function evPre() { return upcoming().some(function (e) { var ts = e.tiers || []; return !!eventById(e.id) && !!ts.length && (e.onSale === false || !ts.some(function (t) { return t.onSale; })) && !ts.every(function (t) { return tierLeft(t) === 0; }); }); }
  function evShown() { if (document.hidden) return false; var n = S.layers.length, h = $(C.mount); return n ? S.layers[n - 1] === "buy" || S.layers[n - 1] === "checkout" && o14On() : !!(h && h.classList.contains("active")); }
  function evFlush() { if (evDirty && evShown() && S.layers[S.layers.length - 1] === "checkout") { if (o14Sync(true)) { evDirty = false; if (S.layers.indexOf("buy") >= 0) renderLayer("buy"); } return; } var a = document.activeElement; if (!evDirty || !evShown() || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))) return; evDirty = false; if (S.layers.length) renderLayer("buy"); else render(); }   // 購票頁開著就只重畫購票頁；SHOP 首頁在關掉上面那頁時本來就會重畫
  function evReload() {
    if (C.demo) return Promise.resolve();
    var seen = n14EvSig();
    return loadEvents().then(function () { if (n14EvSig() !== seen) evDirty = true; evFlush(); evWatch(); });
  }
  function o14Top() { return o14On() && S.layers[S.layers.length - 1] === "checkout" && !document.hidden; }   /* B638T：選票頁開著 → 剩幾張、賣完沒有，約 16 秒更新一次；沒搶到在等的時候 8 秒一次；付款面板開著就不問 */
  function evNeed() { return (evPre() && evShown()) || (evDirty && !document.hidden) || o14Top(); }   // 還沒開賣而且正看著；或有新資料還沒畫上去
  var evTurn = false;
  function evWatch() {
    if (C.demo || evPollT || !evNeed()) return;
    evPollT = setInterval(function () {
      evFlush();
      if (!evNeed()) { clearInterval(evPollT); evPollT = 0; return; }
      evTurn = !evTurn;
      if ((evPre() && evShown()) || (o14Top() && (S.o14Wait || evTurn) && !o14Busy() && !document.querySelector("#ecpg-sheet.in"))) evReload();
    }, 8000);
  }
  function isLive(t) { return t.status === "valid" && !t.expired; }
  function validTickets() { return S.tickets.filter(isLive); }
  /* B641T（CÉON 12/28「掃完之後 QR 應該變成另外一種顏色，不能直接消失，除非轉出去」）：入場過的票在活動結束前留在原位，QR 換綠色 */
  function isIn(t) { return !!t && t.status === "used" && !t.expired && !t._out; }
  function isShown(t) { return !!t && !t._out && (isLive(t) || isIn(t)); }
  /* A duplicate ID or payload must not draw two identical entry codes. Retain
     the ticket summary so the buyer can refresh instead of losing the show. */
  function n14Tickets(list) {
    var ids = new Map(), codes = new Map();
    function count(map, key) { map.set(key, (map.get(key) || 0) + 1); }
    list.forEach(function (t) {
      if (!is14(t.eventId)) return;
      count(ids, t.id);
      var value = qrOf(t);
      if (value) count(codes, value.trim());
    });
    return list.map(function (t) {
      if (!is14(t.eventId)) return t;
      var invalid = ids.get(t.id) > 1 ||
        isShown(t) && (!qrOf(t) || codes.get(qrOf(t).trim()) !== 1);
      if (!invalid) return t;
      return Object.assign({}, t, { qr: null, qrUsed: null });
    });
  }
  function n14HasCode(t) {
    if (t && t.eventId === "meet-20270214" && (t.refunded || t.voided)) return false;
    var q = t && (isLive(t) ? t.qr : t.qrUsed);
    return typeof q === "string" && !!q.trim();
  }
  function qrOf(t) { return !t || t._out || is14(t.eventId) && !n14HasCode(t) ? null : isLive(t) ? t.qr : isIn(t) ? t.qrUsed || null : null; }
  function inTx(t) { return (sxEN() ? "✓ Admitted" : "✓ 已入場") + (t.usedAt ? " " + hm(t.usedAt) : ""); }
  var QR_IN = "#0f7a45";
  function pastTickets() { return S.tickets.filter(function (t) { return !isLive(t); }); }
  function ticketById(id) { return S.tickets.filter(function (t) { return t.id === id; })[0] || outFor(null).filter(function (t) { return t.id === id; })[0] || null; }
  /* B410T（CÉON 11/03）：轉出去的票不要消失，灰色留在票夾，寫轉給誰、什麼時候；不能入場 */
  function outFor(evId) { return (S.out || []).filter(function (x) { return (!evId || x.eventId === evId) && !S.tickets.some(function (t) { return t.id === x.id; }); }).map(function (x) { return Object.assign({}, x, { _out: true, status: "transferred" }); }); }
  function ticketsFor(evId) { return validTickets().filter(function (t) { return t.eventId === evId; }); }
  function eventById(id) { return S.events.filter(function (e) { return e.id === id; })[0] || null; }
  /* 即將到來的活動 = 還沒結束的場次 ＋ 我手上有效票的場次 */
  function upcoming() {
    var map = {};
    S.events.forEach(function (e) { var c = closeMs(e); if (c == null || c > Date.now()) map[e.id] = e; });
    validTickets().forEach(function (t) { if (!map[t.eventId]) map[t.eventId] = Object.assign({ id: t.eventId }, t.event || {}); });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return String(a.startAt || "").localeCompare(String(b.startAt || "")); });
  }
  function nextMine() { var v = validTickets().slice().sort(function (a, b) { return String(a.event && a.event.startAt || "").localeCompare(String(b.event && b.event.startAt || "")); }); return v[0] || null; }

  /* ---------- 提醒（本機記住＋送到後台登記，粉絲不用重按） ---------- */
  function remindKey(k) { return "tk:rm:" + k; }
  function reminded(k, ev) {
    if (lsGet(remindKey(k))) return true;
    if (ev && /聽片/.test(ev.name || "") && lsGet("album-the-sky:interest")) return true;   // 舊「我想去」＝2/13 聽片會提醒
    return false;
  }
  function setRemind(k) {
    lsSet(remindKey(k), "1"); hap(15); toast("開賣時會通知你 ✓");
    var em = S.email || (unlockCreds() || {}).email || lsGet(K.email) || "";
    if (em) api("/interest", { email: em, event: String(k).slice(0, 40) }).catch(function () {});
  }

  /* ---------- 周邊資料（讀 app 既有設定與購買紀錄，不寫死） ---------- */
  function merchItems() {
    // Design fixtures are opt-in, ticket-demo-only, and never saved as ownership.
    if (C.demo && /[?&]shopdemo=design(?:&|$)/.test(location.search) && window.THE_SKY_SHOP) return window.THE_SKY_SHOP.demoItems.map(function(i){return Object.assign({},i);});
    var CFG = window.ALBUM_CONFIG || {}, M = CFG.merch || {}, owned = jget(C.merchKey), un = jget(C.unlockKeys[0]), fp = jget(C.unlockKeys[1]);
    var list = [
      { key: "album", idx: -1, name: CFG.albumTitle || "THE SKY", type: "digital", label: "數位特典", desc: "數位專輯", img: CFG.coverPoster || CFG.coverImage || "", owned: !!un.unlocked, since: un.ts || null, benefits: ["完整專輯線上收聽", "每日抽卡・小卡收藏"], go: "player" },
      { key: "signal", idx: -1, name: "SIGNAL", type: "digital", label: "數位特典", desc: "Chance 私訊頻道", img: "assets/images/avatar.jpg", owned: !!(fp.unlocked || fp.full), since: fp.ts || null, benefits: ["Chance 的私訊頻道", "獨家影片・語音"], go: "mood" },
    ];
    (M.items || []).forEach(function (it, idx) {
      if (!it.productKey || String(it.productKey).indexOf("ticket") === 0) return;   // 票不算周邊
      var rec = owned[it.productKey];
      if (it.hidden && !rec) return;
      var drop = it.dropAt ? twParse(it.dropAt) : NaN;
      var soon = !rec && ((M.comingSoon && !it.onSale) || it.comingSoon || (!isNaN(drop) && drop > Date.now()));
      var sold = !rec && it.limited && it.left === 0;
      list.push({ key: it.productKey, idx: idx, name: it.name || it.productKey, type: "physical", label: it.serial ? "限量周邊" : "實體收藏", desc: it.desc || "", img: it.image || "", owned: !!rec,
        since: rec && (rec.ts || rec.at) || null, serial: rec && rec.serial || null, order: rec && (rec.orderRef || rec.code || rec.merchantTradeNo) || null, benefits: [], go: null,
        dropAt: isNaN(drop) ? null : it.dropAt, soon: soon, sold: sold, price: it.price, limited: it.limited, serialAll: !!it.serial });
    });
    return list;
  }
  function cabinet() { var l = merchItems(); return { all: l, owned: l.filter(function (i) { return i.owned; }) }; }
  function dropLabel(i) { if (i.type === "digital") return i.label; if (i.sold) return "SOLD OUT"; if (i.dropAt) { var t = tw(i.dropAt); return (t.getUTCMonth() + 1) + "/" + t.getUTCDate() + " " + hm(i.dropAt); } return i.limited ? "ONLY " + i.limited : "即將上架"; }
  function itemBtn(i) {
    if (i.owned) return "";
    if (i.type === "digital") return '<button class="ibtn buy" data-act="goto" data-go="purchase">去解鎖</button>';
    if (i.sold) return '<button class="ibtn" disabled>SOLD OUT</button>';
    if (!i.soon && i.price) return '<button class="ibtn buy" data-act="mbuy" data-key="' + esc(i.key) + '">NT$' + esc(i.price) + ' 購買</button>';
    return reminded("merch-" + i.key) ? '<button class="ibtn done" data-act="noop">✓ 已設定提醒</button>' : '<button class="ibtn" data-act="mremind" data-key="' + esc(i.key) + '">開賣時通知我</button>';
  }

  /* ---------- 收藏首頁 ---------- */
  var root, body;
  function mount() {
    if (document.getElementById("tk-root")) return;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var design = document.createElement("link"); design.rel = "stylesheet"; design.href = C.base + "shop-design.css?v=B461T"; document.head.appendChild(design);
    var edition = document.createElement('link'); edition.rel='stylesheet';edition.href=C.base+'shop-edition.css?v=B461T';document.head.appendChild(edition);
    root = document.createElement("div"); root.id = "tk-root"; root.className = "tk";
    var host = $(C.mount), before = host && $(C.before, host);
    if (host && before) host.insertBefore(root, before); else (host || document.body).appendChild(root);
    body = root;
    root.addEventListener("click", onClick);
    var lay = document.createElement("div"); lay.id = "tk-layers"; document.body.appendChild(lay);
    lay.addEventListener("click", onClick);
    lay.addEventListener("submit", function (e) { e.preventDefault(); });
    document.addEventListener("keydown", shopKeys);
    document.addEventListener("keydown", function (e) {   /* B473T：票夾的「用 email 找回你的票」也一樣，鍵盤的前往／完成可以送出 */
      if (e.key !== "Enter" || e.isComposing || !e.target) return;
      if (e.target.id === "tk-em") { e.preventDefault(); var w = $("#tk-otpwrap"); if (w && w.style.display === "block") { var o = $("#tk-otp"); if (o) o.focus(); } else sendOtp(); }
      else if (e.target.id === "tk-otp") { e.preventDefault(); doLogin(); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229 || !e.target || !e.target.closest || !e.target.closest(".tk-layer[data-layer=checkout]")) return;   /* B473T：中文輸入法選字時按的 Enter 不算，不然名字打到一半就被送去付款 */
      if (e.target.id === "tk-bem") { e.preventDefault(); var n = $("#tk-bnick"); if (n) n.focus(); }
      else if (e.target.id === "tk-bnick") { e.preventDefault(); if (o14On()) { var o14p = $("#tk-bph"); if (o14p) o14p.focus(); return; } startPayment(); }
      else if (e.target.id === "tk-bph" && o14On()) { e.preventDefault(); e.target.blur(); }
    });
  }
  
function dataNotice() {
    return (C.demo ? '<p class="tk-demo" role="status">DEMO 設計示範 · 收藏與票券皆非真實權限，不能入場</p>' : '') +
      (S.eventsError || S.mineError ? '<div class="tk-error" role="status">' + esc(S.eventsError || S.mineError) + '<button data-act="retry-data">重新載入</button></div>' : '');
  }


  // Text magnification can change after rotation or after changing the device
  // setting. The line box follows font metrics without changing any user text.
  (function () {
    if (!window.ResizeObserver || !document.body) return;
    var measure = document.createElement("span");
    measure.setAttribute("aria-hidden", "true");
    measure.style.cssText = "position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;font:400 20px/1 -apple-system,sans-serif";
    measure.textContent = "M";
    document.body.appendChild(measure);
    var fit = function () {
      var h = measure.getBoundingClientRect().height;
      document.documentElement.classList.toggle("n14-reader", h > 22);
      document.documentElement.classList.toggle("n14-jumbo", h > 33);
    };
    fit();
    new ResizeObserver(fit).observe(measure);
  })();
  /* Screen transitions can redraw a layer in full, including its previous trigger. */
  function n14Focus(node) {
    if (!node || !node.isConnected || node.disabled) return;
    try { node.focus({ preventScroll: true }); } catch (err) {}
  }
  function n14Layer(el) {
    var kind = el.dataset.layer, titles = {
      buy: ["演唱會資訊", "Concert details"], checkout: ["選票與結帳", "Tickets and checkout"],
      pass: ["出示票券", "Show ticket"], wallet: ["我的票", "My tickets"],
      bought: ["購買結果", "Purchase result"], done: ["付款狀態", "Payment status"]
    };
    var title = titles[kind];
    if (!title || !(kind === "wallet" && document.querySelector(".sv14")) && !el.querySelector(".n14-detail,.o14,.n14-pass,.n14-index,.n14-receipt,.p14")) return;
    el.setAttribute("data-n14-layer", "");
    n14Dialog(el, o14L(title[0], title[1]));
  }
  function n14Dialog(el, label) {
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", label); el.tabIndex = -1;
    // Focus the page, never a text field or a payment action on entry.
    requestAnimationFrame(function () {
      var active = document.activeElement;
      if (!el.isConnected || el.contains(active) || qrIsOpen() || v3dEl) return;
      if (el === sheetEl ? ovTop() === el : !ovTop() && el === layerEl(S.layers[S.layers.length - 1])) n14Focus(el);
    });
  }
  function n14SheetStart(el) {
    if (!el.classList.contains("show")) el.__trigger = document.activeElement;
    if (el.getAttribute("aria-modal") !== "true") return;
    el.removeAttribute("role"); el.removeAttribute("aria-modal");
    el.removeAttribute("aria-label"); el.removeAttribute("tabindex");
  }
  function n14SheetReady(el) {
    requestAnimationFrame(function () {
      if (!el.classList.contains("show")) return;
      var box = el.querySelector(".o14-box"), title = box && box.querySelector("h3,h4");
      if (!box && el.querySelector(".tk-menu,.tkm-flow") && document.querySelector("#screen-merch.active .sv14")) {
        n14Dialog(el, el.querySelector(".tkm-flow") ? o14L("周邊訂單", "Merch orders") : o14L("帳戶", "Account"));
      }
      if (box) n14Dialog(el, title && title.textContent.trim() || o14L("購票資料", "Ticket details"));
    });
  }
  function n14RestoreFocus(from) {
    if (!from || !from.hasAttribute("aria-modal")) return;
    var trigger = from.__trigger, act = trigger && trigger.dataset && trigger.dataset.act;
    from.__trigger = null;
    requestAnimationFrame(function () {
      if (ovTop() || qrIsOpen() || v3dEl) return;
      var parent = S.layers.length ? layerEl(S.layers[S.layers.length - 1]) : document.querySelector("#screen-merch.active");
      if (!parent || from === parent) return;
      if (!from.__tier && trigger && trigger.isConnected && parent.contains(trigger) && !trigger.disabled) return n14Focus(trigger);
      if (trigger && (act === "open-pass" || act === "open-mine-pass")) {
        var oldTier = from.__tier || (trigger.closest(".n14-stub") || { dataset:{} }).dataset.tier;
        var same = Array.prototype.find.call(parent.querySelectorAll(".n14-stub .cb-go:not(:disabled)"), function (q) {
          return q.dataset.act === act && (oldTier ? q.closest(".n14-stub").dataset.tier === oldTier : q.dataset.id === trigger.dataset.id);
        });
        if (same) {
          n14Focus(same);
          if (S.n14Scroll) S.n14Scroll.done = true;
          var bounds = same.getBoundingClientRect();
          if (bounds.top < 48 || bounds.bottom > innerHeight - 90) same.scrollIntoView({ block: "center" });
          return;
        }
      }
      var next = act && /^[a-z0-9-]+$/.test(act) && parent.querySelector('[data-act="' + act + '"]:not(:disabled)');
      n14Focus(next || parent.querySelector(".n14-main") || parent);
    });
  }
  function n14ModalKeys(e, current) {
    if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return true;
    if (e.key !== "Escape" && e.key !== "Tab") return false;
    if (v3dEl) return true;
    var qr = qrIsOpen() && qrEl && qrEl.__concert, over = qr ? qrEl : ovTop();
    var scope = over || current;
    if (!scope || !(scope === sheetEl && scope.querySelector(".o14-box")) && !scope.matches('.c14-q,#r14,#p14-q,#p14-ov,.ecpg-14,[aria-modal="true"].tk-layer,[aria-modal="true"].tk-sheet')) return false;
    if (e.key === "Escape") {
      e.preventDefault();
      if (e.repeat) return true;
      if (qr) qrClose();
      else if (over) ovBack(over);
      else if (!S.payBusy && !S.confirming) back();
      return true;
    }
    if (e.key !== "Tab") return false;
    var items = Array.from(scope.querySelectorAll('button,input,textarea,select,iframe,summary,a[href],[tabindex]')).filter(function (x) {
      return x.tabIndex >= 0 && !x.disabled && x.getClientRects().length &&
        !x.closest('[inert],[hidden]') && getComputedStyle(x).visibility !== "hidden";
    });
    var first = items[0], last = items[items.length - 1], a = document.activeElement;
    if (!first || !scope.contains(a) || (e.shiftKey ? a === first || a === scope : a === last)) {
      e.preventDefault();
      if (first) (e.shiftKey ? last : first).focus();
      else n14Focus(scope);
    }
    return true;
  }
function shopKeys(e) {
    var topSheet = sheetEl && sheetEl.classList.contains('show') ? sheetEl : null;
    var activeLayer = S.layers.length ? layerEl(S.layers[S.layers.length-1]) : null;
    var scope = topSheet || activeLayer;
    if (n14ModalKeys(e, scope)) return;
    if(e.key==='Escape' && scope){e.preventDefault();if(topSheet)closeSheet();else back();return;}
    if((e.key==='Enter'||e.key===' ') && e.target.matches('[role="button"][data-act]')){e.preventDefault();e.target.click();return;}
    if(e.key==='Tab' && scope){var items=Array.from(scope.querySelectorAll('button:not(:disabled),input,summary,a[href],[tabindex="0"]')).filter(function(x){return x.getClientRects().length&&!x.closest('[inert]');});if(!items.length)return;var first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||!scope.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!scope.contains(document.activeElement))){e.preventDefault();first.focus();}}
  }

/* B284T: reconcile the SHOP home only. Do not recreate decoded photos on data refresh. */
  /* The same decoded image survives stock refreshes. Keep a failed image out of
     the global retry loop. Try once automatically, then only when the connection
     or the viewer returns, never as a consequence of re-rendering the cart. */
  function n14WakePoster() {
    var img = window.__n14Hero;
    if (!img || !img.__n14Failed || !img.isConnected || document.hidden || navigator.onLine === false) return;
    clearTimeout(img.__n14Retry);
    var wait = Math.max(0, (img.__n14Next || 0) - Date.now());
    img.__n14Retry = setTimeout(function () {
      if (img !== window.__n14Hero || !img.__n14Failed || !img.isConnected || document.hidden || navigator.onLine === false) return;
      img.__n14Failed = false;
      img.__n14Next = Date.now() + 1500;
      var src = img.__n14Source;
      img.src = src + (src.indexOf("?") === -1 ? "?" : "&") + "r=" + Date.now();
    }, Math.min(1500, wait));
  }
  window.addEventListener("online", n14WakePoster);
  window.addEventListener("pageshow", function (e) { if (e.persisted) n14WakePoster(); });
  document.addEventListener("visibilitychange", n14WakePoster);
  function n14PlacePoster(root) {
    var slot = root.querySelector("[data-n14-poster]");
    if (!slot) return;
    var src = new URL(asset(C14.photo), document.baseURI).href, hero = window.__n14Hero;
    if (!(hero instanceof HTMLImageElement) || (hero.__n14Source || hero.src) !== src) {
      var warm = window.__shopPrewarm;
      var already = warm && Array.isArray(warm.keep) && warm.keep.find(function (item) {
        return item instanceof HTMLImageElement && item.src === src;
      });
      hero = window.__n14Hero = already || new Image();
      hero.alt = "";
      hero.decoding = "async";
      hero.fetchPriority = "high";
      if (!already) hero.src = src;
    }
    if (slot.firstChild === hero) return;
    if (!hero.__n14Source) {
      hero.__n14Source = src;
      hero.draggable = false;
      hero.onerror = function () {
        this.hidden = this.__n14Failed = true;
        this.removeAttribute("src");
        if (!this.__n14Next) {
          this.__n14Next = Date.now() + 900;
          this.__n14Retry = setTimeout(n14WakePoster, 900);
        }
      };
      hero.onload = function () {
        clearTimeout(this.__n14Retry);
        this.hidden = this.__n14Failed = false;
      };
      if (hero.complete && !hero.naturalWidth) hero.onerror();
    }
    slot.appendChild(hero);
  }
function patchShopHome(host,html){
    var template=document.createElement("template"); template.innerHTML=html;
    syncShopNode(host,template.content);
    n14PlacePoster(host);
  }
  function syncShopNode(oldNode,newNode){
    if (newNode.nodeType === 1 && newNode.hasAttribute("data-n14-poster") && oldNode.hasAttribute("data-n14-poster") && oldNode.firstChild && oldNode.firstChild === window.__n14Hero) return;
    if(oldNode.nodeType===3){if(oldNode.nodeValue!==newNode.nodeValue)oldNode.nodeValue=newNode.nodeValue;return;}
    if(oldNode.nodeType===1&&newNode.nodeType===1){
      Array.from(oldNode.attributes).forEach(function(a){if(!newNode.hasAttribute(a.name))oldNode.removeAttribute(a.name);});
      Array.from(newNode.attributes).forEach(function(a){if(oldNode.getAttribute(a.name)!==a.value)oldNode.setAttribute(a.name,a.value);});
    }
    var children=Array.from(newNode.childNodes);
    children.forEach(function(next,i){
      var prev=oldNode.childNodes[i];
      if(!prev){oldNode.appendChild(next.cloneNode(true));return;}
      if(prev.nodeType!==next.nodeType||prev.nodeName!==next.nodeName){oldNode.replaceChild(next.cloneNode(true),prev);return;}
      syncShopNode(prev,next);
    });
    while(oldNode.childNodes.length>children.length)oldNode.removeChild(oldNode.lastChild);
  }

/* ════ B314T：SHOP 首頁精簡版（大圖＋名稱＋一句＋真實價格／狀態＋一個主按鈕）════
   文字／圖片／開關在 shop-content-t314.js；價格、狀態、活動資料仍讀後台。?shopv=old 看舊首頁。 */
function sxEN() { return window.SKY_LANG === "en"; }
function sxT(o) { if (!o) return ""; if (typeof o === "string") return o; return (sxEN() ? o.en : o.zh) || o.zh || ""; }
function sxTr(s) { try { return sxEN() && window.SkyShopLanguage ? window.SkyShopLanguage.translate(String(s || "")) : String(s || ""); } catch (e) { return String(s || ""); } }
/* B565T（CÉON 11/14）：沒有退款按鈕，退款一律寫信。門票、周邊、卡包、成功頁、訂單卡都用同一句 */
var REFUND_TX = "需要退款，請寫 email 到 heartbeats0693@gmail.com。";
function refundTx() { return sxEN() ? "For refunds, please email heartbeats0693@gmail.com." : REFUND_TX; }
function sxWhen(iso) {
  var d = iso ? new Date(Date.parse(iso) + 8 * 3600e3) : null; if (!d || isNaN(d)) return "";
  var hh = d.getUTCHours(), mm = ("0" + d.getUTCMinutes()).slice(-2);
  if (sxEN()) {
    var W = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()], M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()];
    return W + ", " + M + " " + d.getUTCDate() + " · " + ((hh % 12) || 12) + ":" + mm + (hh < 12 ? " AM" : " PM") + " Taipei time";
  }
  return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + "（" + "日一二三四五六"[d.getUTCDay()] + "）" + ("0" + hh).slice(-2) + ":" + mm + " 台北時間";
}
function sxCard(o) {
  return '<article class="sx-card sx-' + o.kind + '" data-sx="' + o.kind + '">' +
    '<div class="sx-media' + (o.contain ? ' contain' : '') + '"' + (o.act ? ' data-act="' + o.act + '"' + (o.ev ? ' data-ev="' + esc(o.ev) + '"' : '') : '') + ' aria-hidden="true">' +
      '<img src="' + esc(o.img) + '" alt="" loading="lazy" decoding="async"' + (o.imgPos ? ' style="object-position:' + esc(o.imgPos) + '"' : '') + ' onerror="var q=this.parentNode;if(q)q.classList.add(\'noimg\');this.remove()">' +
    '</div>' +
    '<div class="sx-body">' +
      (o.kicker ? '<div class="sx-kicker">' + esc(o.kicker) + '</div>' : '') +
      '<h2 class="sx-name">' + esc(o.name) + '</h2>' +
      (o.facts ? '<p class="sx-facts">' + o.facts.filter(Boolean).map(esc).join('<br>') + '</p>' : '') +
      (o.line ? '<p class="sx-line">' + esc(o.line) + '</p>' : '') +
      '<div class="sx-row"><span class="sx-status ' + (o.stCls || '') + '">' + esc(o.status) + '</span>' + (o.price ? '<span class="sx-price">' + o.price + '</span>' : '') + '</div>' +
      '<button type="button" class="sx-cta' + (o.ghost ? ' ghost' : '') + '"' + (o.act && !o.disabled ? ' data-act="' + o.act + '"' : '') + (o.ev ? ' data-ev="' + esc(o.ev) + '"' : '') + (o.disabled ? ' disabled aria-disabled="true"' : '') + '>' + esc(o.cta) + '</button>' +
      (o.note ? '<p class="sx-note">' + esc(o.note) + '</p>' : '') +
    '</div>' +
  '</article>';
}
function sxHomeHTML(mine, ev) {
  var C = window.SHOP_T314 || { order: ["event", "letters", "pack"], cards: {}, info: {} }, K = C.cards || {}, en = sxEN(), out = [];
  (C.order || []).forEach(function (kind) {
    var c = K[kind] || {}; if (c.show === false) return;
    if (kind === "event") {
      if (!ticketsVisible()) return;
      if (!ev) { if (S.loading) out.push('<article class="sx-card sx-skel" aria-busy="true"><div class="sx-media"></div><div class="sx-body"><div class="sx-name">' + (en ? "Loading…" : "載入中…") + '</div></div></article>'); return; }
      var tiers = ev.tiers || [], minP = tiers.length ? Math.min.apply(null, tiers.map(function (t) { return +t.price || 0; }).filter(function (n) { return n > 0; })) : (+ev.price || 0);
      var onSale = tiers.length ? tiers.some(function (t) { return t.onSale; }) : !!ev.onSale;
      var soldOut = tiers.length ? tiers.every(function (t) { return t.left === 0; }) : false;
      var cap = ev.capacity || tiers.reduce(function (a, t) { return a + (+t.cap || 0); }, 0);
      var venue = ev.venue ? sxTr(ev.venue) : (en ? "Venue to be announced" : "地點待公布");
      var o = { kind: "event", img: c.img || SHOP_TEXT.assets.portrait, imgPos: c.imgPos, kicker: "", name: sxTr(ev.name || "CHANCE"),
        facts: [sxWhen(ev.startAt) || (en ? "Time to be announced" : "時間待公布"), venue + (cap ? (en ? " · " + cap + " seats" : " · " + cap + " 席") : "")], ev: ev.id };
      if (mine) { o.status = en ? "Ticket purchased" : "已購票"; o.stCls = "ok"; o.cta = en ? "My ticket" : "我的票"; o.act = "open-now"; }
      else if (soldOut) { o.status = en ? "Sold out" : "已售完"; o.stCls = "off"; o.cta = en ? "Sold out" : "已售完"; o.disabled = true; }
      else if (onSale) { o.status = en ? "On sale" : "販售中"; o.stCls = "ok"; o.price = minP ? "NT$" + minP.toLocaleString("en-US") + (tiers.length > 1 ? (en ? " from" : " 起") : "") : ""; o.cta = en ? "Get tickets" : "購票"; o.act = "open-buy"; }
      else {
        var qn = qNo(ev.id);
        o.status = saleTx(en); o.stCls = "pre"; o.act = "open-buy"; o.ghost = true;
        o.cta = preLbl(en);   // B459T：提前排隊改成開賣前先登入
        o.note = en ? "Joining is free — no payment. We'll email you when tickets go on sale." : "排隊不用付款，開賣時寄信通知你。";
      }
      out.push(sxCard(o)); return;
    }
    if (kind === "letters") {
      if (!lettersVisible()) return;
      out.push(sxCard({ kind: "letters", img: c.img || SHOP_HOME_LETTERS.img, contain: true, name: sxT(c.name) || SHOP_HOME_LETTERS.title, line: sxT(c.line),
        status: LETTERS_CFG.demo ? (en ? "Demo · No charge" : "Demo · 不會收費") : (en ? "Monthly limit" : "每月限量"), stCls: LETTERS_CFG.demo ? "demo" : "ok",
        price: "NT$" + LETTERS_CFG.price + (en ? " / letter" : " / 封"), cta: sxT(c.cta) || SHOP_HOME_LETTERS.cta, act: "shop-letters" }));
      return;
    }
    if (kind === "pack") {
      cxLoad();
      var i = cxItem(), can = cxCanBuy(i), si = cxShipInfo();
      var line = sxT(c.line) || [si.tw ? (en ? (si.tw === "台灣免運" ? "Free shipping in Taiwan" : si.tw.replace("台灣運費", "Taiwan shipping")) : si.tw) : "", si.over ? (en ? si.over.replace("海外運費", "International") : si.over.replace("海外運費", "海外")) : ""].filter(Boolean).join(" · ");
      out.push(sxCard({ kind: "pack", img: c.img || i.img || CX_FALLBACK.img, contain: true, act: "cxl-pack", name: sxT(c.name) || sxTr(i.short || i.name), line: line,
        status: !CX.items ? (en ? "Loading…" : "載入中…") : i.soldOut ? (en ? "Sold out" : "已售完") : can ? (en ? "On sale" : "販售中") : (en ? "Coming soon" : "即將開賣"),
        stCls: i.soldOut ? "off" : can ? "ok" : "pre", price: CX.items ? cxNT(i.price) : "", cta: can ? (sxT(c.cta) || (en ? "Buy" : "購買")) : (en ? "View details" : "查看商品"), ghost: !can }));
    }
  });
  var si2 = cxShipInfo();
  var info = '<details class="sx-info"' + (S.sxInfo ? ' open' : '') + '><summary>' + esc(sxT((C.info || {}).title) || (en ? "Delivery & purchase terms" : "配送與購買須知")) + '</summary><div class="sx-info-b">' +
    '<p>' + esc(en ? "Taiwan: free shipping, dispatched within 7 business days after payment. Tracking details are emailed after dispatch." : "台灣：免運，付款後 7 個工作天內寄出，寄出後寄信給你追蹤號碼。") + '</p>' +
    (si2.over ? '<p>' + esc(en ? "International: " + si2.over.replace("海外運費 ", "") + " shipping via Chunghwa Post ePacket." : "海外：" + si2.over.replace("海外運費 ", "運費 ") + "，以中華郵政國際 e 小包寄出。") + '</p>' : '') +
    (si2.pick ? '<p>' + esc(en ? "Event pickup: free, collect in person at the long table beside Hall A (8F) on Dec 27 with your order number and name." : "生日會現場領取：免運，12/27 當天到8F A 廳旁長桌報訂單編號與姓名領取。") + '</p>' : '') +
    '<p>' + esc(en ? "All prices in New Taiwan dollars (TWD). Prices, shipping and quantity limits are shown again before payment." : "價格皆為新台幣。付款前會再列一次金額、運費與數量限制。") + '</p>' +
    '<p>' + (en ? 'Full <button type="button" class="cx9-ln" data-open-terms="terms">purchase terms</button> and <button type="button" class="cx9-ln" data-open-terms="privacy">privacy policy</button>.' : '完整<button type="button" class="cx9-ln" data-open-terms="terms">《購買須知》</button>與<button type="button" class="cx9-ln" data-open-terms="privacy">《隱私權政策》</button>，點一下就能看（也在 OWN →「更多設定」→「使用規則」）。') + '</p>' +   // B483T：SHOP 最下方的購買須知／隱私權政策拿掉了，這裡改成直接點開
  '</div></details>';
  return '<div class="sx" data-no-translate>' +
    '<header class="sx-top"><h1 class="sx-h1">' + esc(sxT(C.title) || "SHOP") + '</h1>' + acctBtnHTML("sx-acct", en) + '</header>' +
    out.join("") + info +
  '</div>';
}
document.addEventListener("toggle", function (e) { if (e.target && e.target.classList && e.target.classList.contains("sx-info")) S.sxInfo = e.target.open; }, true);
(function () {
  if (document.getElementById("sx-style")) return;
  var st = document.createElement("style"); st.id = "sx-style";
  st.textContent = "#tk-root:has(> .sx){padding:0}" +
  ".sx{--g:#E8BF7A;--gl:rgba(232,191,122,.45);--ink:#F3EEEA;--soft:#CFC7D4;--dim:#A8A1B4;min-height:100%;background:#0B090D;color:var(--ink);font-family:'Noto Sans TC',-apple-system,'PingFang TC',sans-serif;-webkit-font-smoothing:antialiased;padding:0 16px calc(132px + env(safe-area-inset-bottom))}" +
  ".sx *{box-sizing:border-box}.sx button{font-family:inherit;-webkit-tap-highlight-color:transparent}" +
  ".sx-top{display:flex;align-items:center;justify-content:space-between;padding:calc(env(safe-area-inset-top) + 14px) 2px 14px}" +
  ".sx-h1{margin:0;font-family:'Bodoni Moda','Noto Serif TC',serif;font-weight:400;font-size:26px;letter-spacing:.32em;color:var(--g)}" +
  ".sx-acct{width:44px;height:44px;border:0;background:none;padding:0;cursor:pointer}.sx-acct img{width:40px;height:40px;display:block;margin:2px}" +
  ".sx-card{border:1px solid rgba(232,191,122,.22);border-radius:20px;overflow:hidden;background:#141118;margin:0 0 16px}" +
  ".sx-media{position:relative;aspect-ratio:16/10;background:radial-gradient(120% 90% at 50% 30%,#2a2230,#120f15);overflow:hidden;cursor:pointer}" +
  ".sx-media img{width:100%;height:100%;object-fit:cover;display:block}.sx-media.contain{aspect-ratio:16/9}.sx-media.contain img{object-fit:contain;padding:12px}" +
  ".sx-media.noimg::after{content:'';position:absolute;inset:0;background:radial-gradient(80% 60% at 50% 40%,rgba(232,191,122,.12),transparent)}" +
  ".sx-body{padding:16px 16px 18px}" +
  ".sx-kicker{font-size:12.5px;letter-spacing:.16em;color:var(--g);margin:0 0 4px}" +
  ".sx-name{margin:0;font-family:'Noto Serif TC',serif;font-weight:500;font-size:22px;line-height:1.3;color:var(--ink)}" +
  ".sx-facts{margin:8px 0 0;font-size:15px;line-height:1.6;color:var(--soft)}.sx-line{margin:6px 0 0;font-size:15px;line-height:1.55;color:var(--soft)}" +
  ".sx-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap}" +
  ".sx-status{display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--soft)}.sx-status::before{content:'';width:7px;height:7px;border-radius:50%;background:#8f877b}" +
  ".sx-status.ok::before{background:#7fd39b}.sx-status.pre::before{background:var(--g)}.sx-status.off::before{background:#d77b7b}.sx-status.demo::before{background:#b9a3ff}" +
  ".sx-price{font-family:'Bodoni Moda',serif;font-size:20px;color:var(--g);letter-spacing:.02em}" +
  ".sx-cta{display:block;width:100%;min-height:50px;margin-top:14px;border:0;border-radius:999px;background:linear-gradient(135deg,#F0DCA8,#D2A65C);color:#211705;font-size:16px;font-weight:700;letter-spacing:.06em;cursor:pointer}" +
  ".sx-cta.ghost{background:transparent;color:var(--g);border:1px solid var(--gl)}.sx-cta[disabled]{background:#2a262e;color:#8f877b;border:0;cursor:default}" +
  ".sx-cta:active{transform:scale(.985)}.sx-note{margin:10px 0 0;font-size:13.5px;line-height:1.5;color:var(--dim);text-align:center}" +
  ".sx-skel .sx-media{animation:sxp 1.4s ease-in-out infinite}@keyframes sxp{50%{opacity:.55}}" +
  ".sx-info{border-top:1px solid rgba(255,255,255,.08);margin-top:8px}.sx-info summary{list-style:none;display:flex;justify-content:space-between;align-items:center;min-height:52px;font-size:15px;color:var(--soft);cursor:pointer}" +
  ".sx-info summary::-webkit-details-marker{display:none}.sx-info summary::after{content:'＋';color:var(--g);font-size:18px}.sx-info[open] summary::after{content:'－'}" +
  ".sx-info-b p{margin:0 0 10px;font-size:14px;line-height:1.65;color:var(--soft)}.sx-info-links{display:flex;gap:18px}" +
  ".sx-info-links button{background:none;border:0;padding:10px 0;min-height:44px;color:var(--g);font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}" +
  "@media (min-width:600px){.sx{max-width:560px;margin:0 auto}}" +
  "@media (prefers-reduced-motion:reduce){.sx-skel .sx-media{animation:none}}";
  document.head.appendChild(st);
})();

function render() {
    if (!body) return;
    var vt = validTickets(), ups = upcoming(), cab = cabinet();
    var nextEv = ups.filter(function (e) { return !!eventById(e.id); })[0];   /* B434T：購票區只放可購買的活動；已購票一律在「我的票」 */
    var drops = cab.all.filter(function (i) { return !i.owned && i.soon && i.dropAt; }).sort(function (a, b) { return twParse(a.dropAt) - twParse(b.dropAt); });
    var dropLine = drops.length ? drops[0].name.replace(/^THE SKY\s*/, "") + " " + md(drops[0].dropAt) + " 開賣" : "實體與數位特典";
    patchShopHome(body, referenceCoverHTML(vt, nextEv, cab, dropLine));   /* B314T */
    body.querySelectorAll("#sv3-mine canvas[data-qr]").forEach(function (c) { var v = c.getAttribute("data-qr"); if (c.__qr !== v) { c.__qr = v; drawQR(c, v, 120); } });   /* B359T */
    S.coverClock = coverClockKey();
    S.layers.forEach(function (l) { renderLayer(l); });
  }
  /* B200T：SHOP 首頁 v3 樣式，隨 JS 注入 */
  (function(){ if(document.getElementById('sv3-style')) return; var st=document.createElement('style'); st.id='sv3-style'; st.textContent="/* B200T · SHOP 首頁 v3（文字可改；校準 853×1844×0.504→430） */\n#tk-root:has(> .sv3){padding:0}\n.sv3{--sv3-bg:#0B090D;--sv3-ink:#F3EEEA;--sv3-soft:#CFC7D4;--sv3-dim:#9A93A8;--sv3-gold:#E8BF7A;--sv3-gl:rgba(232,191,122,.55);--sv3-gf:rgba(232,191,122,.22);--sv3-pad:5.35%;\n  position:relative;width:100%;margin:0;min-height:100%;background:var(--sv3-bg);color:var(--sv3-ink);\n  font-family:'Noto Sans TC',-apple-system,'PingFang TC',sans-serif;font-size:14px;line-height:1.7;-webkit-font-smoothing:antialiased;\n  padding-bottom:calc(126px + env(safe-area-inset-bottom))}\n.sv3 *{box-sizing:border-box}\n.sv3 button{font-family:inherit;cursor:pointer;border:0;background:none;color:inherit;text-align:left;padding:0;margin:0;-webkit-tap-highlight-color:transparent}\n.sv3 img{display:block;max-width:100%}\n.sv3 .bd{font-family:'Bodoni Moda','Noto Serif TC',serif;font-weight:400;font-optical-sizing:none;font-variation-settings:\"opsz\" 11}\n.sv3-bg{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}\n.sv3-bg-img{position:absolute;top:-2%;left:-4%;width:112%;height:auto;filter:contrast(1.05) saturate(.9)}\n.sv3-bg-left{position:absolute;inset:0;background:linear-gradient(98deg,rgba(11,9,13,.86) 0%,rgba(11,9,13,.56) 22%,rgba(11,9,13,.1) 46%,transparent 62%)}\n.sv3-bg-fade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,9,13,.30) 0%,rgba(11,9,13,.08) 14%,rgba(11,9,13,.18) 40%,rgba(11,9,13,.46) 52%,rgba(11,9,13,.78) 63%,rgba(11,9,13,.95) 74%,#0B090D 82%)}\n.sv3-wrap{position:relative;z-index:2;padding:0 var(--sv3-pad)}\n.sv3-cover{position:relative}\n.sv3-cover::before{content:'';float:left;padding-top:123.7%}\n.sv3-cover::after{content:'';display:table;clear:both}\n.sv3-top{padding-top:21px}\n.sv3-brand{font-size:10.5px;letter-spacing:.28em;line-height:1.4;color:var(--sv3-gold);text-transform:uppercase;margin:0 0 9px;white-space:nowrap}\n.sv3-h1{font-family:'Noto Serif TC',serif;font-weight:500;font-size:51px;line-height:1.08;letter-spacing:.08em;color:var(--sv3-gold);white-space:nowrap;margin:0;text-shadow:0 2px 22px rgba(0,0,0,.55)}\n.sv3-sub{font-family:'Noto Serif TC',serif;font-weight:400;font-size:12.5px;letter-spacing:.14em;line-height:1.7;color:var(--sv3-ink);margin:6px 0 0;text-shadow:0 1px 10px rgba(0,0,0,.6)}\n.sv3-side-l{margin-top:6px}\n.sv3-rule{width:1px;height:37px;background:var(--sv3-gl);margin-bottom:9px}\n.sv3-side-en{font-size:8.5px;letter-spacing:.2em;line-height:1.6;color:var(--sv3-gold);text-transform:uppercase}\n.sv3-side-en .dash{display:block;width:10px;height:1px;background:var(--sv3-gl);margin-top:9px}\n.sv3-ts{position:absolute;top:22px;right:0;width:56px;height:56px;z-index:3}\n.sv3-ts img{width:56px;height:56px}\n.sv3-side-zh{position:absolute;top:108px;right:0;width:12px;z-index:3;display:flex;flex-direction:column;align-items:center;font-family:'Noto Serif TC',serif;font-weight:400;font-size:9px;line-height:12px;color:var(--sv3-ink);text-shadow:0 1px 10px rgba(0,0,0,.9)}\n.sv3-side-zh span{display:block;height:12px}\n.sv3-side-zh .vd{width:1px;height:10px;background:var(--sv3-gl);margin:3px 0 5px;display:block}\n.sv3-side-zh .pd{height:12px;position:relative}\n.sv3-side-zh .pd::after{content:'';position:absolute;left:5px;top:6px;width:2px;height:2px;border-radius:50%;background:var(--sv3-ink)}\n.sv3-sig{position:absolute;right:-2px;top:75.8%;width:84px;z-index:3;opacity:.96}\n.sv3-higher{position:absolute;right:3px;top:89.7%;width:40px;z-index:3;font-size:7.5px;letter-spacing:.18em;line-height:1.7;color:var(--sv3-ink);text-align:left;text-transform:uppercase;text-shadow:0 1px 8px rgba(0,0,0,.85)}\n.sv3-higher::after{content:'';display:block;width:24px;height:1px;background:var(--sv3-gl);margin-top:8px}\n.sv3-sec{position:relative}\n.sv3-sec-hd{display:flex;align-items:center;gap:14px;margin-bottom:13px}\n.sv3-sec-num{font-size:10.5px;letter-spacing:.24em;color:var(--sv3-gold);text-transform:uppercase;white-space:nowrap}\n.sv3-sec-line{flex:1;height:1px;background:linear-gradient(90deg,var(--sv3-gl),rgba(232,191,122,.15))}\n.sv3-block{display:block;width:100%;position:relative}\n.sv3-block:active{opacity:.85}\n.sv3-block[disabled]{cursor:default}\n.sv3-grid{display:grid;grid-template-columns:minmax(160px,1fr) min(190px,44%);gap:12px;align-items:start}\n.sv3-block-h{font-family:'Noto Serif TC',serif;font-weight:500;font-size:26px;line-height:1.28;letter-spacing:.03em;color:var(--sv3-ink);margin:0 0 9px;text-shadow:0 2px 14px rgba(0,0,0,.5)}\n.sv3-block-m{font-family:'Noto Sans TC',sans-serif;font-weight:400;font-size:13.5px;line-height:1.7;letter-spacing:0;color:var(--sv3-soft);margin:0}\n.sv3-block-m .num{font-family:'Bodoni Moda',serif;font-weight:400;font-optical-sizing:none;font-variation-settings:\"opsz\" 11;font-size:15px;color:var(--sv3-gold)}\n.sv3-go{display:inline-flex;align-items:center;gap:8px;margin-top:14px;font-family:'Noto Sans TC',sans-serif;font-size:14px;letter-spacing:.04em;color:var(--sv3-gold);padding-bottom:6px;border-bottom:1px solid var(--sv3-gl)}\n.sv3-go i{font-style:normal;font-size:15px}\n.sv3-go.on{animation:sv3glow 2.8s ease-in-out infinite}\n@keyframes sv3glow{0%,100%{text-shadow:none}50%{text-shadow:0 0 14px rgba(232,191,122,.55)}}\n.sv3-ticket{width:100%;transform:rotate(-7deg);transform-origin:60% 40%;filter:drop-shadow(0 12px 22px rgba(0,0,0,.55));margin-top:4px}\n.sv3-ticket svg{width:100%;height:auto;display:block}\n.sv3-merch-grid{grid-template-columns:minmax(160px,1fr) min(190px,44%)}\n#sv3-merch .sv3-sec-hd{margin-bottom:8px}\n#sv3-merch .sv3-block-h{margin-bottom:6px}\n#sv3-merch .sv3-go{margin-top:10px}\n#sv3-merch{padding-bottom:24px}\n.sv3-merch-wrap{position:absolute;right:-6px;top:-72px;width:min(216px,50%);aspect-ratio:567/640;transform:rotate(1.5deg);filter:drop-shadow(0 14px 24px rgba(0,0,0,.55));z-index:1;pointer-events:none}\n.sv3-merch-wrap img{width:100%;height:100%;object-fit:cover;border-radius:3px}\n.sv3-divide{height:1px;background:linear-gradient(90deg,var(--sv3-gf),transparent);margin:10px 0 10px}\n@media (min-width:431px){.sv3-h1{font-size:56px}.sv3-block-h{font-size:29px}.sv3-sub{font-size:13.5px}.sv3-block-m{font-size:14.5px}}\n@media (max-width:399px){.sv3-h1{font-size:46px}.sv3-block-h{font-size:24px}.sv3-sig{width:76px}}\n@media (max-width:359px){.sv3{--sv3-pad:5.6%}.sv3-brand{font-size:9.5px;letter-spacing:.24em}.sv3-h1{font-size:38px}.sv3-sub{font-size:11.5px}.sv3-block-h{font-size:21px}.sv3-block-m{font-size:12.5px}.sv3-grid,.sv3-merch-grid{grid-template-columns:minmax(128px,1fr) min(160px,44%);gap:10px}.sv3-sig{width:64px}.sv3-side-zh{top:100px}}\n@media (prefers-reduced-motion:reduce){.sv3-go.on{animation:none}}\n"; document.head.appendChild(st); })();

  /* 2/14 · SHOP. Keep the same image element during inventory refreshes. */
  function n14Date(ev) {
    var d = tw(ev.startAt);
    if (!d || !isFinite(d.getTime())) return { date: "02.14", day: o14L("日期待確認", "Date TBD"), time: "" };
    return {
      date: ("0" + (d.getUTCMonth() + 1)).slice(-2) + "." + ("0" + d.getUTCDate()).slice(-2),
      day: sxEN() ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()] : wk(ev.startAt),
      time: hm(ev.startAt), year: String(d.getUTCFullYear())
    };
  }
  function n14Place(ev) {
    return sxEN() ? "NUZONE · 2F, Civic Blvd., Taipei" : ev.venue || "NUZONE（統創企業大樓 2F）";
  }
  function n14Price(ev) {
    var prices = (ev.tiers || []).map(function (t) { return Number(t.price); }).filter(function (p) { return isFinite(p) && p > 0; });
    return prices.length ? Math.min.apply(null, prices) : 0;
  }
  function n14Home(ev, vt) {
    var issue = n14EvState(), found = !!ev;
    if (!found) ev = { id: "meet-20270214", tiers: [] };
    var d = found ? n14Date(ev) : {}, st = found && !issue ? laState(ev) : {};
    var price = n14Price(ev), ready = found && !issue && !st.soldOut && !st.notOpen && price;
    var desc = issue === "loading" ? o14L("正在載入場次…", "Loading event…") :
      issue === "failed" ? o14L("暫時無法更新票況", "Availability is offline.") :
      issue || !found ? o14L("目前未開放購票", "Sales unavailable.") : "";
    if (ready) {
      var offered = (ev.tiers || []).filter(function (t) { return o14Cap(ev, t) > 0 && tierBuyable(ev, t); });
      if (offered.length) price = n14Price({ tiers: offered });
      else ready = false;
    }
    var mine = vt.filter(function (t) { return t.eventId === ev.id; }).sort(awOrd);
    var usable = mine.filter(function (t) { return isLive(t) && !t.transferPending && n14HasCode(t); });
    var shownPasses = awShow(ev.id), totalPasses = Math.max(mine.length, shownPasses.length);
    var firstPass = usable[0] || mine[0] || awShow(ev.id)[0], showCode = usable.length && qrUnlocked(ev);
    var cta = st.soldOut ? o14L("已售完 · 查看場次", "Sold out · Event info") : ready ? o14L("選票購買", "Get tickets") : o14L("查看票種", "View tickets");
    if (desc) cta = issue === "loading" ? desc : o14L("重新整理票況", "Refresh availability");
    var when = [d.year, d.date].filter(Boolean).join(".") + "　" + d.day + "　" + d.time;
    var label = o14L("出道十年　首場演唱會", "First Solo Concert");
    return '<div class="sv3 sv14"><div class="sv3-wrap">' +
      '<section id="sv3-tickets" class="n14-hero' + (mine.length ? ' n14-owned' : '') + (st.notOpen && !st.soldOut ? ' n14-pre' : '') + '">' +
      '<div class="n14-head"><span>CHANCE</span>' + acctBtnHTML("n14-acct", sxEN()) + '</div>' +
      '<button type="button" class="sv3-block n14-main" data-act="' + (desc ? "n14-refresh" : "open-buy") + '" ' + (issue === "loading" ? 'disabled aria-busy="true" ' : "") + 'data-ev="' + esc(ev.id) + '">' +
      '<span class="n14-portrait" aria-hidden="true"><span class="n14-plate"><span>10<sup>th</sup></span></span><span class="n14-image" data-n14-poster></span></span>' +
      '<span class="n14-info"><span class="sv3-block-h" role="heading" aria-level="1"><span class="n14-sr">CHANCE </span>' + label + '</span>' +
      (found ? '<span class="n14-when">' + esc(when) + '</span>' : '') +
      '<span class="n14-venue">' + esc(desc && issue !== "loading" ? desc : found ? n14Place(ev) : "") + '</span>' +
      (st.notOpen && !st.soldOut ? cdBoxes("sv3-cdb") : "") +
      '<span class="sv3-go sv3-block-m n14-action' + (ready ? ' on' : '') + '">' +
        '<span>' + cta + '</span>' + (ready ? n14Stamp() + '<span class="n14-cost">' + (sxEN() ? "From " : "") + '<span class="num">' + nt(price) + '</span>' + (sxEN() ? "" : " 起") + '</span>' : "") +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 12h17M13 5l7 7-7 7"/></svg>' +
      '</span></span></button>' +
      (firstPass ? '<button type="button" class="n14-wallet" data-act="open-mine-pass" data-id="' + esc(firstPass.id) + '">' +
        (showCode ? o14L("出示我的票 · 共 " + totalPasses + " 張", "Show my tickets (" + totalPasses + ")") : o14L("查看我的票 · 共 " + totalPasses + " 張", "View tickets (" + totalPasses + ")")) + n14InCount(shownPasses) + '<span aria-hidden="true">›</span></button>' : "") +
      '</section><div class="sv3-divide"></div>' + cxHomeHTML() + myHomeHTML() +
      '</div></div>';
  }

function referenceCoverHTML(vt, ev, cab, dropLine) {
    if ((!ev || is14(ev)) && ticketsVisible()) return n14Home(ev, vt);
    var proof = /[?&]shopcover=reference(?:&|$)/.test(location.search);
    var stat = S.loading && !S.tickets.length && !S.events.length ? '載入中…' : vt.length ? vt.length + ' 張有效票券' : '還沒有票';
    var eventLine = ev ? md(ev.startAt) + ' · ' + (ev.name || 'CHANCE') : S.loading ? '活動載入中…' : '新活動即將公布';
    var days = ev && startMs(ev) ? String(Math.max(0, Math.ceil((startMs(ev) - Date.now()) / 864e5))) : '—';
    var count = cab.owned.length + ' / ' + cab.all.length + ' 已收藏';
    var _tiers = (ev && ev.tiers) || null;
    var _minP = _tiers && _tiers.length ? Math.min.apply(null, _tiers.map(function(t){return +t.price||0;}).filter(function(n){return n>0;})) : (ev && ev.price || 0);
    var _onSale = _tiers && _tiers.length ? _tiers.some(function(t){return t.onSale;}) : (ev && ev.onSale);
    var _soldOut = _tiers && _tiers.length ? _tiers.every(function(t){return t.left===0;}) : false;
    var T = SHOP_TEXT, A = T.assets;
    var goLabel = _soldOut ? T.goSoldOut : _onSale ? T.goTickets : T.goRemind;
    var evName  = is14(ev) ? 'CHANCE 出道十年 首場演唱會' : ev ? (ev.name || 'CHANCE') : (S.loading || S.evFail ? '載入中…' : '尚未公布活動');
    var evDate  = ev && ev.startAt ? (md(ev.startAt) + '（' + wk(ev.startAt) + '）' + hm(ev.startAt)) : '';
    var evVenue = ev ? (ev.venue || '地點待公布') : '';
    var capacity=ev && (ev.capacity || (_tiers || []).reduce(function(a,t){return a+(+t.cap||0);},0));
    var evCapacity=is14(ev) ? '三種票・全場站立・不選座位' : capacity ? '活動名額 '+capacity+' 席' : '';
    var evPrice = _minP ? '<span class="num">NT$' + _minP.toLocaleString('en-US') + '</span>' + (_tiers && _tiers.some(function (t) { return +t.price > _minP; }) ? (sxEN() ? ' and up' : ' 起') : (sxEN() ? ' each' : ' ／張')) : '';   // B460T：只有一種票價不寫「起」
    /* B250T：還沒開賣 → 先不放任何介紹，只留「入場票 · N 席」；開賣後自動恢復 */
    var _pre = ev && !_onSale && !_soldOut;
    var _soldSeat = !!(ev && _soldOut && seatEv(ev));   /* SV2（CÉON 12/13 選 A）：選位場次售完，卡片照原本進活動頁（規則都在），活動頁底部才有「看座位圖」 */
    /* B475T（CÉON 11/10）：12/27 生日會的 SHOP 背景換成生日會海報，跟舊照片一樣滿版、同樣位置。
       海報下方「CHANCE 生日會／日期／地點」那段裁掉不用，文字照舊。舊照片留著，別的場次照舊用。 */
    var _bg = ev && is14(ev) ? asset(C14.photo) : ev && v2EvOk(ev.id, ev) ? BDAY_POSTER : A.portrait;
    if (_pre) {
      var _cap = ev.capacity || (_tiers || []).reduce(function (a, t) { return a + (+t.cap || 0); }, 0);
      /* B575T（CÉON 11/15）：開賣前也顯示價格 */
      evVenue = ev.venue || '地點待公布';
      goLabel = saleShort(sxEN());   /* B575T：只寫開賣時間，不提登入 */
    }
    if(/^微風影城\s*(\d+\s*樓\s*)?A\s*廳$/.test(evVenue))evVenue += ' · 台北';   /* B337T：場地改成 8 樓 A 廳也照舊加「台北」 */
    var zhParts = String(T.sideZh).split('｜');
    var zhHTML  = zhParts.map(function(part, idx){
      var chars = part.split('').map(function(c){ return c === '。' ? '<span class="pd"></span>' : '<span>' + esc(c) + '</span>'; }).join('');
      return chars + (idx < zhParts.length-1 ? '<i class="vd"></i>' : '');
    }).join('');
    var merchSub = esc(count) + (dropLine ? '<br>' + esc(dropLine) : '');
    return '<div class="sv3">' +
      '<div class="sv3-bg"><img class="sv3-bg-img" width="900" height="1350" decoding="async" src="' + esc(_bg) + '" alt=""><div class="sv3-bg-left"></div><div class="sv3-bg-fade"></div></div>' +
      '<div class="sv3-wrap">' +
        '<section class="sv3-cover">' +
          '<header class="sv3-top"><div class="sv3-brand bd">' + esc(T.brand) + '</div><h1 class="sv3-h1">' + esc(T.title) + '</h1><p class="sv3-sub">' + esc(T.subtitle) + '</p></header>' +
          '<div class="sv3-side-l" aria-hidden="true"><div class="sv3-rule" style="visibility:hidden"></div><div class="sv3-side-en bd">' + T.sideEn.map(esc).join('<br>') + '</div></div>' +
           acctBtnHTML("sv3-ts", sxEN()) +   /* B476T：原本是 T｜S 標誌，換成文字入口 */
          '<img class="sv3-sig" src="' + esc(A.signature) + '" alt="The Sky">' +
          '<div class="sv3-higher bd">' + T.higher.map(esc).join('<br>') + '</div>' +
        '</section>' +
        (ticketsVisible() ? '<section class="sv3-sec" id="sv3-tickets">' +
          '<div class="sv3-sec-hd"><span class="sv3-sec-num bd">' + esc(T.secTickets) + '</span><i class="sv3-sec-line"></i></div>' +
          '<button class="sv3-block" data-act="open-buy" data-ev="' + esc(ev ? ev.id : '') + '"' + (_soldOut && !_soldSeat && !is14(ev) ? ' disabled' : '') + '>' +   /* SV2：選位場次售完 → 卡片還是能按，進活動頁 */
            '<div class="sv3-grid"><div><h2 class="sv3-block-h">' + esc(evName) + '</h2>' + (ev && !_soldOut && !is14(ev) ? '<p class="sv3-lead">這一次，我們見面吧。</p>' : '') + '</div><div class="sv3-ticket">' + sv3TicketSVG(ev) + '</div></div><p class="sv3-block-m sky-event-facts">' + [evDate ? esc(evDate + ' · 台北時間') : (ev || !(S.loading || S.evFail) ? '時間待公布' : ''), evVenue ? esc(evVenue) : '', evCapacity ? esc(evCapacity) : '', evPrice].filter(Boolean).join('<br>') + '</p>' +
            '<span class="sv3-go sv3-buy' + (_onSale ? ' on' : '') + (_soldOut ? ' sv3-sold' : '') + '"' + (!ev && (S.loading || S.evFail) || _pre ? ' style="' + (_pre ? 'display:none' : 'visibility:hidden') + '"' : '') + '>' + esc(goLabel) + (_onSale && _minP ? ' <small>NT$' + _minP.toLocaleString('en-US') + (_tiers && _tiers.some(function (t) { return +t.price > _minP; }) ? (sxEN() ? ' & up' : ' 起') : '') + '</small>' : '') + '</span>' +   /* B443T：購票按鈕，動作和價格同一行 */
            (_pre ? cdBoxes('sv3-cdb') + '<span class="pv-gold">' + (is14(ev) ? (sxEN() ? 'See the tickets' : '先看票種和時間') : sxEN() ? 'See the seat map & event' : '先看座位圖與活動') + ' <i>›</i></span>' : '') +
            (_soldSeat ? '<span class="pv-gold">' + (sxEN() ? 'See the event & seat map' : '看活動與座位圖') + ' <i>›</i></span>' : '') +   /* SV2 */   /* B576T：開賣倒數；B578T：改成四格；B579T（CÉON 選 Figma 4）：金色實心「先看座位圖與活動 ›」 */
          '</button>' +
        '</section>' +
        '<div class="sv3-divide"></div>' : '') +   /* B310T：票券區塊可隱藏 */
        cxHomeHTML() +
        myHomeHTML() +   /* B359T：第三區「我的票」 */
      '</div>' +
    '</div>';
  }
/* B359T：SHOP 第三區「我的票」——票（入場 QR）和周邊訂單都放在這裡，不用先點活動 */
function myHomeHTML() {
    var vt = validTickets().concat(S.tickets.filter(isIn)), od = (S.morders || []).filter(function (o) { return o.status !== "refunded"; }), login = !!(S.session || unlockCreds());
    var h = '<section class="sv3-sec" id="sv3-mine"><div class="sv3-sec-hd"><span class="sv3-sec-num bd">' + esc((ticketsVisible() ? "03" : "02") + " / MY TICKETS") + '</span><i class="sv3-sec-line"></i></div>' +
      '<div class="sv3-mine"><div class="sv3-mine-hd"><h2 class="sv3-block-h">我的票</h2>' + (vt.length || od.length ? '<button class="sv3-mine-all" data-act="open-wallet">全部 <i>→</i></button>' : '') + '</div>';
    var exp = S.expired && !S.session, stale = S.stale && !!S.session;   /* B563T：登入過期／連不上時，不能寫成「還沒有票」 */
    if (stale) h += mineNote();
    if (!vt.length && !od.length && !stale) {
      h += '<p class="sv3-mine-empty">' + (exp ? (sxEN() ? "Your login has expired. Please sign in again to see your tickets." : "登入已過期，請重新登入就能看到你的票。") : login ? (pastTickets().length || outFor(null).length ? (sxEN() ? "No upcoming tickets. Used or transferred tickets are in My tickets." : "沒有即將到來的票。入場過或送出去的票，在「我的票」裡。") : "這個帳號還沒有票或周邊訂單。") : "已經買過？用購買時的 Email 找回你的票和周邊訂單。") + '</p>' +
        '<button class="sv3-mine-btn" data-act="open-wallet">' + (exp ? (sxEN() ? "Sign in again" : "重新登入") : login ? "打開我的票" : "用 Email 找回") + ' <i>→</i></button>';
    }
    var seenEv = {};   // B413T（CÉON 11/03）：一場有很多張票時，SHOP 只放一張卡、寫「共 N 張」，點進去用上方切換看其他張
    var evK = function (t) { return AW_ON ? awKey(awEv(t.eventId)) : t.eventId; };   // B429T：同場次跨訂單、跨舊 id 只放一張
    vt.filter(function (t) { var k = evK(t); if (seenEv[k]) return false; seenEv[k] = 1; return true; }).forEach(function (t) {
      var nEv = vt.filter(function (x) { return evK(x) === evK(t); }).length;
      if (AW_ON && is14(t.eventId)) {
        h += n14Index({ id: t.eventId, ev: awEv(t.eventId), shop: true });
        return;
      }
      var ev = Object.assign({}, eventById(t.eventId) || {}, t.event || {}), qr = isIn(t) || t.qr && qrUnlocked(ev);
      /* B560T（CÉON 11/13，Figma 選 A「票根」）：像一張實體票——左邊海報、右邊活動資訊，虛線撕開處寫張數和「出示 QR」；不在卡上放 QR（多張時會以為掃一次全部進場） */
      var wk = (function () { try { var d0 = new Date(ev.startAt); return isNaN(d0) ? "" : (sxEN() ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] : ["日", "一", "二", "三", "四", "五", "六"])[new Date(d0.getTime() + 8 * 3600e3).getUTCDay()]; } catch (e) { return ""; } })();
      var one = nEv === 1 && t.seatId, gone = !isLive(t);   /* B641T：這場的票都入場了 */
      h += '<button class="sv3-mine-tk tka" data-act="open-mine-pass" data-id="' + esc(t.id) + '" aria-label="' + esc((ev.name || "CHANCE") + "・" + nEv + (sxEN() ? " tickets" : " 張票")) + '">' +
        (v2EvOk(t.eventId, ev) ? '<span class="ph" style="background-image:url(' + esc(asset(is14(t.eventId) ? C14.photo : "shop-assets/bday-1227/ticket-art-v3.jpg")) + ')" aria-hidden="true"></span>' : '<span class="ph no" aria-hidden="true"><b>CHANCE</b></span>') +   /* B563T：生日會海報只給生日會那一場（跟票夾卡同一個判斷）；別的場次不放錯海報 */
        '<span class="bd2"><span class="k">ENTRY PASS</span><b class="h">' + esc(ev.name || "CHANCE") + '</b>' +
        '<span class="m">' + esc(md(ev.startAt)) + (wk ? (sxEN() ? " (" + wk + ")" : "（" + wk + "）") : "") + (is14(t.eventId) ? '<br>' + esc(c14When(t.eventId, hm(ev.startAt))) : ' ' + esc(hm(ev.startAt))) + (ev.venue ? '<br>' + esc(sxTr(ev.venue)) : '') + '</span>' +
        '<span class="row' + (one ? ' one' : '') + '"><span class="n">' + (one ? esc(seatTag(t)) + '<small>' + (sxEN() ? "seat" : "座位") + '</small>' : nEv + '<small>' + (sxEN() ? (nEv > 1 ? "tickets" : "ticket") : "張票") + '</small>') + '</span>' +   /* B563T：只有一張有座位的票時加 one（座位號字小一點、放不下就換行，金色按鈕不被裁掉） */
        '<span class="go' + (qr ? '' : ' wait') + '">' + (gone ? (sxEN() ? "✓ Admitted" : "✓ 已入場") : qr ? (sxEN() ? "Show QR →" : "出示 QR →") : (sxEN() ? "QR coming soon" : "QR 準備中")) + '</span></span></span></button>';
    });
    od.forEach(function (o) {
      var mi = mInfo(o.eventId), it = mi && mi.m && mi.m.items ? mi.m.items[o.code] || mi.m.items[(String(o.code || "")[0])] : null, ev = eventById(o.eventId) || {};
      if (!mi) { S.mineMerchWait = 1; mEnsure(o.eventId); }   // 商品名稱、圖片載到後再畫一次（mEnsure 成功時看這個旗標）
      var st = o.mode === "ship" ? (o.shipped ? "已寄出・追蹤 " + o.shipped.tracking : "活動後寄出") : mPickTx(o);
      h += '<button class="sv3-mine-m" data-act="open-wallet-merch">' + (it && it.img ? '<img src="' + esc(asset(it.img)) + '" alt="" loading="lazy">' : '<span class="ph">🎁</span>') +
        '<div class="tx"><b>' + esc(mLbl(o.eventId, o.code)) + (o.qty > 1 ? " ×" + esc(o.qty) : "") + '</b><span>' + esc(ev.name || "CHANCE") + '</span><span>' + esc(st) + '</span><em>✓ 已付款</em></div></button>';
    });
    return h + '</div></section>';
}
  function sv3TicketSVG(ev){
    var d = ev && ev.startAt ? new Date(ev.startAt) : null;
    var mmdd = d ? (d.getMonth()+1) + '.' + d.getDate() : '';
    return '<svg viewBox="0 0 230 136" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="票券">' +
      '<defs><linearGradient id="sv3pg" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#221d27"/><stop offset=".55" stop-color="#14111a"/><stop offset="1" stop-color="#0c0a10"/></linearGradient>' +
      '<radialGradient id="sv3mn" cx=".37" cy=".31"><stop offset="0" stop-color="#f0d9a2"/><stop offset=".42" stop-color="#9c7c42"/><stop offset="1" stop-color="#241b10"/></radialGradient>' +
      '<filter id="sv3paper"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" result="n"/><feColorMatrix in="n" type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".055"/></feComponentTransfer></filter>' +
      '<mask id="sv3notch"><rect width="230" height="136" fill="#fff"/><circle cx="158" cy="0" r="5" fill="#000"/><circle cx="158" cy="136" r="5" fill="#000"/></mask></defs>' +
      '<g mask="url(#sv3notch)"><rect x="1" y="1" width="228" height="134" rx="8" fill="url(#sv3pg)" stroke="#C9A05A" stroke-width="1.1"/><rect x="1" y="1" width="228" height="134" rx="8" filter="url(#sv3paper)" opacity=".85"/></g>' +
      '<line x1="158" y1="10" x2="158" y2="126" stroke="#C9A05A" stroke-width=".9" stroke-dasharray="4 5" opacity=".8"/>' +
      '<circle cx="122" cy="66" r="30" fill="url(#sv3mn)" opacity=".9"/>' +
      '</svg>';
  }

function coverValue(key,value,reference) {
    return '<span class="' + (value===reference?'tk-cover-a11y':'tk-cover-live tk-cover-live-'+key) + '"' + (key==='status'?' role="status"':'') + '><span>' + esc(value) + '</span></span>';
  }

function coverClockKey() {
    var mine=nextMine(),ev=mine?Object.assign({},eventById(mine.eventId)||{},mine.event||{}):upcoming()[0];
    return [validTickets().length,ev&&ev.id,ev&&startMs(ev)?Math.max(0,Math.ceil((startMs(ev)-Date.now())/864e5)):'',!!(mine&&isEventDay(ev))].join('|');
  }


  /* ---------- 分層導覽 ---------- */
  /* B550T（CÉON 11/13 錄影：卡包沒付回來、往回滑後整片黑）：頁面滑出去的 0.44 秒內舊的那一片還在，這時又開同名的頁，
     畫面會畫到「正在滑出去的舊頁」上，新頁是空的＝全黑。→ 找頁面時先找「不是正在滑出去的」；開新頁前把同名的舊頁先拿掉。買票、周邊、卡包、寫信都走這裡 */
  function layerEl(name) { return document.querySelector('.tk-layer[data-layer="' + name + '"]:not(.out)') || document.querySelector('.tk-layer[data-layer="' + name + '"]'); }
  /* The wide-screen app shell centers each view independently. An earlier page
     must never stick out beside a payment result or receive a second tap. */
  function n14Enter(el, below) {
    if (!el.isConnected || el.classList.contains("out")) return;
    el.classList.add("in");
    if (!below || !below.isConnected || below.classList.contains("out")) return;
    below.classList.add("under");
    if (el.hasAttribute("data-n14-layer") || below.hasAttribute("data-n14-layer")) {
      if (!below.hasAttribute("data-n14-covered")) below.__n14Inert = !!below.inert;
      below.setAttribute("data-n14-covered", "");
      below.inert = true;
    }
  }
  function n14Uncover(el) {
    if (!el.hasAttribute("data-n14-covered")) return;
    el.removeAttribute("data-n14-covered");
    el.inert = !!el.__n14Inert;
    el.style.visibility = "";
  }
  function layerReveal(el) { if (!el || !el.classList.contains("hold")) return; el.classList.remove("hold"); var u = el._under; el._under = null; requestAnimationFrame(function () { requestAnimationFrame(function () { n14Enter(el, u); }); }); }   // B500T
  function coReveal() { layerReveal(layerEl("checkout")); }
  function openLayer(name, opts) {
    var notice = document.getElementById("tkback");
    if (notice && notice.__api) notice.__api.hide();
    if (name === "bought" || name === "done") { S.o14 = null; lsSet("tk:o14", null); }
    opts = opts || {};
    if (name === "wallet") S.walletMerch = !!opts.merch;
    if (name === "mcode") S.mcode = opts.no;
    if (name === "v2qr") S.v2z = opts.id;
    if (name === "pass") { ++n14PassStep; S.sel = opts.sel || S.sel; n14DeliveryWatch = null; }
    if (name === "detail") S.detail = opts.key;
    if (S.layers.indexOf(name) >= 0) { renderLayer(name); var at = S.layers.indexOf(name) + 1; if (opts.front && at < S.layers.length) { S.navTo = at; try { history.go(at - S.layers.length); } catch (e) {} } return; }   /* B638T：我的票的「去購票」：下面已經有購票頁 → 退回那一頁（以前按了沒反應） */
    if (!S.layers.length) { try { var scm = document.getElementById("screen-merch"); S.shopScroll = { el: scm ? scm.scrollTop : 0, win: window.scrollY || 0 }; } catch (e) {} }   // B415T：記住 SHOP 捲到哪
    var underEl = S.layers.length ? layerEl(S.layers[S.layers.length - 1]) : null;   // B466T：推入時下面那頁往左退
    S.layers.push(name); paidMark();
    hPush({});
    Array.prototype.forEach.call(document.querySelectorAll('.tk-layer[data-layer="' + name + '"]'), function (g) { g.remove(); });   /* B550T：同名的舊頁（正在滑出去的）先拿掉 */
    var el = document.createElement("div"); el.className = "tk-layer"; el.setAttribute("data-layer", name); el.__trigger = document.activeElement; var tile = el.__trigger && el.__trigger.closest('.n14-stub'); if (tile) el.__tier = tile.dataset.tier;
    document.getElementById("tk-layers").appendChild(el);
    renderLayer(name);
    document.body.classList.add("tk-open");
    if (opts.hold) { el.classList.add("hold"); el._under = underEl; setTimeout(function () { layerReveal(el); }, 5000); }   // B500T：先進座位圖的話，結帳頁先藏著，座位圖蓋上去才出現（不會先閃結帳頁）；5 秒保底
    else requestAnimationFrame(function () { requestAnimationFrame(function () { n14Enter(el, underEl); }); });
    if (name === "wallet") { try { loadScan().catch(function () {}); } catch (e) {} }   // 進票夾先把相機元件載好，按「相機」時才來得及在手勢內開相機
    if (name === "wallet" || name === "pass" || name === "buy") loadMine(true).then(function () { renderLayer(name); });
    if (name === "buy") evReload();   /* B563T：打開購票頁就重抓活動（開賣了沒） */
    if (name === "pass") { var t = ticketById(S.sel); if (!awUse() && t && !is14(t.eventId) && t.event && qrUnlocked(t.event) && isLive(t)) setTimeout(function () { toast(sxEN() ? "☀︎ Turn your screen brightness all the way up to scan faster" : "☀︎ 把螢幕亮度調到最亮，掃得更快"); }, 400); }
    if (name === "pass" || name === "v2qr") entryWatch(); if (name === "mcode" || name === "bought") pickWatch();
  }
  /* CÉON 11/07：票券頁開著時定時查狀態。掃碼機放行後，App 不用重開就變成「已入場」，放大的 QR 也會收起來 */
  var entryWatchT = null, pickWatchT = null;
  function under() { if (S.layers.length > 1 && S.layers.indexOf("wallet") >= 0) renderLayer("wallet"); render(); }   /* B641T：下面的「我的票」也一起更新 */
  function pickWatch() {   /* B641T */
    clearInterval(pickWatchT);
    pickWatchT = setInterval(function () {
      var top = S.layers[S.layers.length - 1], no = top === "mcode" ? S.mcode : top === "bought" && S.sum ? S.sum.no : null, f = function () { return S.morders.filter(function (o) { return o.tradeNo === no; })[0]; }, o = f();
      if (top !== "mcode" && top !== "bought" || o && (o.pickedAt || !o.qr)) { clearInterval(pickWatchT); pickWatchT = null; return; }
      if (document.hidden || !S.session || !o) return;
      mLoadMine().then(function () { var n = f(); if (n && n.pickedAt && S.layers[S.layers.length - 1] === top) { mineSave(); hap([20, 40, 20]); toast(sxEN() ? "✓ Picked up" : "✓ 已領取"); renderLayer(top); under(); } });
    }, 5000);
  }
  function entryWatch() {
    clearInterval(entryWatchT);
    entryWatchT = setInterval(function () {
      if (document.hidden || !S.session) return;
      var top = S.layers[S.layers.length - 1];
      if (top !== "pass" && top !== "v2qr") { clearInterval(entryWatchT); entryWatchT = null; return; }
      var was = {}, live = false, sig0 = mineSig(); S.tickets.forEach(function (t) { was[t.id] = t.status; if (isLive(t)) live = true; });
      if (!live) { clearInterval(entryWatchT); entryWatchT = null; return; }
      var passOnly = is14((ticketById(qrIsOpen() ? S.v2z : S.sel) || {}).eventId);
      loadMine(true, passOnly).then(function (fresh) {
        if (passOnly && !fresh) return;
        var used = S.tickets.filter(function (t) { return was[t.id] === "valid" && t.status === "used"; });
        if (!used.length) {   /* B563T：不是入場，但票有變（作廢、重發 QR、朋友收下、轉讓到期、登入過期、連不上）→ 也重畫，舊的 QR 不留在畫面上 */
          if (mineSig() === sig0) return;
          if (qrIsOpen() && qrEl.__concert) qrPaint();
          else if (qrIsOpen()) { var z0 = ticketById(S.v2z), l0 = z0 ? v2List(z0.eventId) : []; if (!l0.length) qrClose(); else { if (!l0.some(function (x) { return x.id === S.v2z; })) S.v2z = l0[0].id; qrPaint(); } }
          ["wallet", "pass", "v2qr"].forEach(function (n) { if (S.layers.indexOf(n) >= 0) renderLayer(n); });
          return;
        }
        var ids = used.map(function (t) { return t.id; }), zoomed = S.layers[S.layers.length - 1] === "v2qr" && ids.indexOf(S.v2z) >= 0;
        if (qrIsOpen()) {
          var current = S.v2z, wasOpen = qrEl.__turn, z = ticketById(current);
          qrPaint();
          if (qrEl.__concert) {
            if (z && isIn(z) && ids.indexOf(current) >= 0) setTimeout(function () {
              if (qrIsOpen() && qrEl.classList.contains("in") && qrEl.__turn === wasOpen && S.v2z === current && isIn(ticketById(current))) qrNext();
            }, 1500);
          } else setTimeout(qrNext, 1500);
        }
        if (!qrIsOpen() && !zoomed && ids.indexOf(S.sel) >= 0) {
          var was1 = S.sel, step = n14PassStep;
          setTimeout(function () {
            if (step !== n14PassStep || was1 !== S.sel || qrIsOpen() || S.layers[S.layers.length - 1] !== "pass") return;
            var ut = ticketById(was1);
            if (!ut || !isIn(ut)) return;
            var pool = AW_ON ? awLive(ut.eventId) : ticketsFor(ut.eventId);
            var nx = is14(ut.eventId) ? pool.find(n14ReadyCode) : pool[0];
            if (nx) { S.sel = nx.id; renderLayer("pass"); }
          }, 2500);
        }
        if (ids.indexOf(qrIsOpen() ? S.v2z : S.sel) >= 0 || !used.every(function (t) { return is14(t.eventId); })) { hap([20, 40, 20]); toast(sxEN() ? "✓ Admitted" : "✓ 已入場"); }
        if (zoomed) { S.sel = S.v2z; back(); setTimeout(function () { renderLayer("pass"); }, 180); return; }
        if (S.layers[S.layers.length - 1] === "v2qr") renderLayer("v2qr");
        if (S.layers.indexOf("pass") >= 0) renderLayer("pass"); under();
      });
    }, 5000);
  }
  function paidMark() { document.documentElement.classList.toggle("tk-paidpage", ["done", "bought", "buy", "checkout"].some(function (n) { return S.layers.indexOf(n) >= 0; })); }   // B433T：買完的頁面不跳「已經買過？」；B435T：購票頁、結帳頁也不跳（會蓋住返回和我的票）
  function popLayer(instant) {
    var name = S.layers.pop(); if (!name) return; paidMark();
    var newTop = S.layers.length ? layerEl(S.layers[S.layers.length - 1]) : null;   // B466T：下面那頁回到原位
    if (newTop) { if (instant) { newTop.style.transition = "none"; requestAnimationFrame(function () { newTop.style.transition = ""; }); } newTop.classList.remove("under"); n14Uncover(newTop); }
    if (name === "cxc") { CX.att = (CX.att || 0) + 1; CX.busy = false; CX.st = ""; CX.retry = false; CX.note = ""; }   /* B279T：離開確認訂單＝這次付款嘗試作廢 */
    if (name === "ppstaff") ppsStop();
    if (name === "bought") sumStop();
    if (name === "checkout") coLeave();
    if (name === "mxc" && S.mx) { S.mx.att = (S.mx.att || 0) + 1; S.mx.busy = false; }   /* B375T：離開購買頁＝這次付款嘗試作廢 */
    if (name === "dcl") document.body.classList.remove("dcl-open");   /* B309T */
    if (name === "cxl") document.body.classList.remove("cxl-open");
    var el = layerEl(name); if (el) { if (instant) el.remove(); else { el.classList.remove("in"); el.classList.add("out"); if (el.hasAttribute("data-n14-layer")) el.inert = true; setTimeout(function () { el.remove(); }, el.hasAttribute("data-n14-layer") ? 238 : 440); } } n14RestoreFocus(el);
    if (name === "pass" && newTop && S.layers[S.layers.length-1] === "wallet" && !S.walletMerch && n14WalletDelivery()) {
      var panel = n14ReceiptReview && n14ReceiptReview.seen.size && newTop.querySelector(".n14-reconcile");
      if (panel) {
        panel.outerHTML = n14DeliveryHTML();
        var acknowledge = newTop.querySelector('[data-act="n14-confirm-received"]');
        if (acknowledge) requestAnimationFrame(function () {
          if (acknowledge.isConnected && S.layers[S.layers.length-1] === "wallet") newTop.scrollTop = 0;
        });
      }
      n14FollowDelivery();
    }
    if (name === "done" && o14Top()) o14Sync(true);
    if (!S.layers.length) { document.body.classList.remove("tk-open"); render(); restoreShopScroll(); }
  }
  /* B415T（CÉON 11/03，主畫面 App）：從票券頁返回 SHOP，有時會跳到 SHOP 最上面 → 回來後捲回原本的位置（立刻＋稍後各一次，蓋過 iOS 重排） */
  function restoreShopScroll() {
    var p = S.shopScroll; if (!p) return; S.shopScroll = null;
    var scroll = S.n14Scroll = {};
    var go = function () { if (scroll.done || scroll !== S.n14Scroll) return; try { var scm = document.getElementById("screen-merch"); if (scm && Math.abs(scm.scrollTop - p.el) > 4) scm.scrollTop = p.el; if (Math.abs((window.scrollY || 0) - p.win) > 4) window.scrollTo(0, p.win); } catch (e) {} };
    go(); requestAnimationFrame(go); setTimeout(go, 120); setTimeout(go, 360);
  }
  function back(force) { if (!force && coBackToSeats()) return; if (S.layers.length) { S.navBack = Date.now(); history.back(); } }
  /* B482T（CÉON 11/10）：結帳頁按返回（或左邊緣滑回）＝回到上一步「選座位」，位子保留、照原本的倒數；
     在這個座位圖再按返回，才回到生日會那頁（位子放掉）。「更換座位」打開的座位圖按返回，照舊回到結帳頁 */
  function coBackSeatsOK() {
    if (S.layers[S.layers.length - 1] !== "checkout" || S.seatUI || S.seatOpening || sheetEl && sheetEl.classList.contains("show")) return false;
    var b = S.buy, ev = b && (buyEvent(b.evId) || buyEv());
    return !!(b && ev && seatEv(ev) && seatsOf(b).length && !b.pp);
  }
  function coBackToSeats() { if (!coBackSeatsOK()) return false; seatOpen(true); return true; }
  var TK_APP = !!(window.navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));   // 加到主畫面的 App
  /* B466T（CÉON 11/08）：左邊緣滑動返回（swipe-back gesture）。頁面跟著手指走，下面那頁從左邊慢慢回來、變亮；
     放手時滑超過三分之一或甩得夠快就返回，不然彈回原位。只在「加到主畫面」的 App 開（Safari 自己就有這個手勢，兩個一起會退兩頁） */
  (function () {
    if (!TK_APP && !/[?&]edgeback=1/.test(location.search)) return;   // edgeback=1 只給測試用
    var g = null, EASE = "transform 340ms cubic-bezier(.25,.8,.35,1), filter 340ms cubic-bezier(.25,.8,.35,1)";   // B467T：放手後慢一點；手指已在動，所以不用慢起步
    var reduce = function () { try { return matchMedia("(prefers-reduced-motion: reduce)").matches || innerWidth >= 520; } catch (e) { return false; } };
    document.addEventListener("touchstart", function (e) {
      g = null; var p = e.touches && e.touches[0], n = S.layers.length;
      if (!p || e.touches.length > 1 || p.clientX > 24 || !n || S.seatUI || ovTop() || qrIsOpen()) return;
      var el = layerEl(S.layers[n - 1]); if (!el) return;
      g = { x0: p.clientX, y0: p.clientY, el: el, under: n > 1 ? layerEl(S.layers[n - 2]) : null, w: innerWidth || 375, on: false, dead: false, pts: [{ x: p.clientX, t: Date.now() }], still: reduce() };
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!g || g.dead) return; var p = e.touches[0], dx = p.clientX - g.x0, dy = p.clientY - g.y0;
      if (!g.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g.dead = true; return; } if (dx < 6) return; g.on = true; if (!g.still) { g.el.style.transition = "none"; if (g.under) g.under.style.transition = "none"; } }
      g.pts.push({ x: p.clientX, t: Date.now() }); if (g.pts.length > 5) g.pts.shift();
      if (g.still) return;
      var d = Math.max(0, dx), f = Math.min(1, d / g.w);
      g.el.style.transform = "translate3d(" + d + "px,0,0)";
      if (g.under) { if (g.under.hasAttribute("data-n14-covered")) g.under.style.visibility = "visible"; g.under.style.transform = "translate3d(" + (-25 * (1 - f)) + "%,0,0)"; g.under.style.filter = "brightness(" + (0.65 + 0.35 * f) + ")"; }
    }, { passive: true });
    function end(e, cancel) {
      var s = g; g = null; if (!s || !s.on) return;
      var p = e.changedTouches && e.changedTouches[0], x = p ? p.clientX : s.x0, d = Math.max(0, x - s.x0), a = s.pts[0], v = (x - a.x) / Math.max(1, Date.now() - a.t);
      var go = !cancel && (d > s.w / 3 || (v > 0.45 && d > 24));
      if (s.still) { if (go) { hap(8); back(); } return; }
      s.el.style.transition = EASE; if (s.under) s.under.style.transition = EASE; if (s.under && s.under.hasAttribute("data-n14-covered")) s.under.style.visibility = "";
      if (go && coBackSeatsOK()) {   // B482T：結帳頁滑回＝回到選座位：這頁彈回原位，座位圖從上面打開
        s.el.style.transform = ""; if (s.under) { s.under.style.transform = ""; s.under.style.filter = ""; }
        setTimeout(function () { s.el.style.transition = ""; if (s.under) s.under.style.transition = ""; }, 380);
        hap(8); back(); return;
      }
      if (go) {
        s.el.style.transform = "translate3d(100%,0,0)"; if (s.under) { s.under.style.transform = "translate3d(0,0,0)"; s.under.style.filter = "brightness(1)"; }
        hap(8); back();
        setTimeout(function () { if (s.under) { s.under.style.transition = ""; s.under.style.transform = ""; s.under.style.filter = ""; } }, 380);
      } else {
        s.el.style.transform = ""; if (s.under) { s.under.style.transform = ""; s.under.style.filter = ""; }
        setTimeout(function () { s.el.style.transition = ""; if (s.under) s.under.style.transition = ""; }, 380);
      }
    }
    document.addEventListener("touchend", function (e) { end(e, false); }, { passive: true });
    document.addEventListener("touchcancel", function (e) { end(e, true); }, { passive: true });
  })();
  function closeAll() { closeSheet(); while (S.layers.length) popLayer(); }
  /* B552T（粉絲回報 11/13：周邊購買頁「‹ 返回」一直按不到）：頁面重新載入過（App 更新版本、付款回來、iPhone 把背景的 App 重新整理）以後，
     瀏覽紀錄裡還留著舊的「第 1 層」，新開的頁又記一個「第 1 層」；按返回只退回到舊的那一個，程式以為還在第 1 層，頁面就不關，按幾下都一樣。
     → (1) 一載入就把目前這一筆標成「最底層」；(2) 我們自己的返回鍵／滑動返回，就算紀錄沒對上，也一定關掉最上面那一頁。 */
  try { if (history.state && history.state.tk) history.replaceState(null, ""); } catch (e) {}
  /* B638T（CÉON 12/25 檢查購票流程）：購票須知、票種福利、登入、轉讓、刷卡面板開著時按手機的「上一頁」，以前會把下面整頁關掉、視窗還留在上面。
     → 視窗打開時自己佔一筆瀏覽紀錄（層數不變），上一頁只關最上面那個視窗；付款送出後不關。
     按 ✕ 收掉的那一筆，稍後自己退掉；還沒退掉就按上一頁，會自動再退一筆，不會按了沒反應。i＝第幾筆，用來分出是往回退。 */
  var hiN = 0, ovT = null;
  function hPush(o) { o.tk = S.layers.length; o.i = ++hiN; try { history.pushState(o, ""); } catch (e) { hiN--; } }
  function ovTop() { return document.getElementById("p14-q") || document.getElementById("r14") || document.getElementById("p14-ov") || document.querySelector("#ecpg-sheet.in") || (sheetEl && sheetEl.classList.contains("show") ? sheetEl : null); }
  function ovPush() { clearTimeout(ovT); var h = history.state || {}; if ((S.layers.length || document.getElementById("r14")) && !(h.ov && h.tk === S.layers.length)) hPush({ ov: 1 }); }   /* 朋友從連結收票時，底下還沒有任何一頁：看購票須知按上一頁也只關須知，不會離開 App */
  function ovTidy() { clearTimeout(ovT); ovT = setTimeout(function () { if (S.payBusy && o14On()) return; var h = history.state || {}; if (h.ov && h.tk === S.layers.length && (S.layers.length || !document.getElementById("r14")) && (!ovTop() || !S.layers.length) && Date.now() - (S.navBack || 0) > 2000) { S.selfBack = Date.now(); history.back(); } }, 450); }
  function ovBack(o) {
    if (o.id === "p14-q") p14QuitOff(); else if (o.id === "r14") r14Shut(); else if (o.id === "p14-ov") { if (o.querySelector("[data-p]")) p14Off(); } else if (o.id === "ecpg-sheet") o.querySelector(".ecpg-x").click();
    else if (!(S.confirming && o.querySelector(".p14,.tk-spin"))) { closeSheet(); if (document.getElementById("tk-paycover")) payCover(false); }   // 正在確認付款結果：留在原地，幾秒內就有結果
  }
  window.addEventListener("popstate", function (e) {
    var st = e.state || {}, n = S.layers.length, was = hiN, want = st.tk || 0, mine = !!(S.navBack && Date.now() - S.navBack < 2000), self = S.selfBack && Date.now() - S.selfBack < 2000;
    hiN = st.i || 0; S.selfBack = 0; if (S.navTo) { want = Math.min(want, S.navTo); S.navTo = 0; }
    if (self) { e.tkSelf = 1; return; }   // 我們自己收掉視窗那一筆，畫面不用動
    if (S.landLate) { S.landLate = false; if (n) { hPush({}); return; } }
    if (!n && hiN < was && document.getElementById("r14")) { r14Shut(); return; }   // 朋友收票時看的須知：只關須知
    if (n && !mine && hiN < was) {
      var o = ovTop();
      if (o) { ovBack(o); o = ovTop(); if (o || want < n) hPush(o ? { ov: 1 } : {}); return; }
      if (want >= n && !qrIsOpen() && !v3dEl) return history.back();
    }
    closeSheet(); qrClose(true, true); v3dClose(true); if (document.getElementById("tk-paycover")) payCover(false);   // 只有黑底等待中才收；換頁的返回不要動到「不跳提示」的標記   /* B563T：QR 卡片有自己的一筆紀錄，上一頁只收卡片（那一筆記的層數＝現在的層數，下面不會多關一頁） */
    var anim = TK_APP || mine; S.navBack = 0;   // B466T
    if (mine && S.layers.length && want >= S.layers.length) want = S.layers.length - 1;   // B552T
    var directPass = !want && n === 1 && S.layers[0] === "pass" && layerEl("pass");
    while (S.layers.length > want) popLayer(!anim);
    if (directPass && directPass.__seenPass) {
      directPass.__backToShop = Date.now();
      n14QuickReview(directPass);
    }
  });
  function bar(backLabel, center, right) {
    return '<div class="tk-bar"><button data-act="back" class="tk-back" aria-label="返回' + esc(backLabel ? "（" + backLabel + "）" : "") + '"><span class="chev">‹</span>返回</button><div class="c">' + esc(center) + '</div><button class="r" ' + (right ? 'data-act="' + right.act + '" aria-label="' + esc(right.label) + '"' : 'disabled style="opacity:0"') + '>' + (right ? right.icon : "") + '</button></div>';
  }
  function renderLayer(name) {
    var el = layerEl(name); if (!el) return;
    if (name === "wallet") { el.innerHTML = walletHTML(); n14FollowDelivery(); n14ShowEarlier(el,name); }
    if (name === "pass") { el.innerHTML = passHTML(); n14ShowTransferProgress(el); }
    if (name === "merch") el.innerHTML = merchHTML();
    if (name === "detail") el.innerHTML = detailHTML();
    if (name === "buy") { var bh = buyHTML(), bk = bh.replace(/(data-cd="[dhms]">)\d+/g, "$1"); if (el.__bk === bk && el.querySelector(".c14h")) return; el.__bk = bk; el.innerHTML = bh; el.classList.toggle("la-on", !!el.querySelector(".la")); el.classList.toggle("c14-on", !!el.querySelector(".c14h")); laShape(el); }   /* B281T */
    if (name === "checkout") {   /* B473T：切到別的 App 或螢幕鎖住再回來會重畫這頁。以前打到一半的姓名會被清空、鍵盤被收掉；現在正在輸入就不重畫，要重畫也先把欄位記下來 */
      if (o14On() && el.querySelector(".o14") && (S.payBusy || document.querySelector("#ecpg-sheet.in.ecpg-14"))) return;
      var cae = document.activeElement, cbz = !S.payBusy && el.querySelector('[data-act="co-pay"].pm-busy');   /* B563T：付款鈕還在轉圈、但已經不是在等後台（從綠界回來了）→ 就算游標還停在欄位裡也要重畫，不然按鈕會一直轉、不能再按 */
      if (el.innerHTML && cae && el.contains(cae) && /^(INPUT|SELECT|TEXTAREA)$/.test(cae.tagName)) { if (!cbz) return; try { cae.blur(); } catch (eB) {} }
      if (S.buy && el.innerHTML) { var cn = el.querySelector("#tk-bnick"), cp = el.querySelector("#tk-bph"); if (cn && cn.value) S.buy.nick = cn.value; if (cp && cp.value) S.buy.phone = cp.value; }
      /* B528T（mobile-native：回來的頁面要停在離開時的位置）：英文版重畫結帳頁時記住捲到哪、畫完放回去，上方多出提示也不讓下面的內容跳 */
      var keepY = null;
      var KY_SEL = [".tkc-ev", ".tk-seatamt", ".tk-seathint", ".tkc-fields", ".tkc-who", ".tkc-f", ".tkc-after", ".tkm-sum", ".tkb-total", ".tkc-terms", ".tkc-agree", ".tk-pay-en"];
      if (el.innerHTML) { var sc0 = el.scrollTop > 0 ? el : el.querySelector(".tkb"); if (sc0 && sc0.scrollTop > 0) { var mid = sc0.getBoundingClientRect().top + sc0.clientHeight / 2, best = null; KY_SEL.forEach(function (q) { var n = el.querySelector(q); if (!n) return; var t = n.getBoundingClientRect().top, d = Math.abs(t - mid); if (!best || d < best.d) best = { q: q, t: t, d: d }; }); if (best) keepY = { st: sc0.scrollTop, q: best.q, top: best.t, inner: sc0 !== el }; } }   /* 對準畫面中間最近的那一塊，不是對準早就捲出畫面的票卡頂 */
      var o14y = el.querySelector(".o14-sc"); o14y = o14y ? o14y.scrollTop : 0;
      el.innerHTML = checkoutHTML(); var o14e = el.querySelector(".o14-sc"); el.classList.toggle("o14-on", !!o14e); if (o14e) { o14e.scrollTop = o14y; o14Keep(); }
      if (keepY) { try { if (window.SkyShopLanguage && window.SkyShopLanguage.apply) window.SkyShopLanguage.apply(); } catch (eL) {} }   /* 先換成英文（英文比較長）再對位置，不然翻譯晚一步又把下面推下去 */
      if (keepY) { var sc1 = keepY.inner ? el.querySelector(".tkb") : el, an1 = el.querySelector(keepY.q); if (sc1 && an1) { sc1.scrollTop = keepY.st; sc1.scrollTop += an1.getBoundingClientRect().top - keepY.top; } }
    }
    if (name === "cxl") { el.innerHTML = cxListHTML(); document.body.classList.add("cxl-open"); }   /* B309T */
    if (name === "mxc") {   /* B375T：生日周邊購買頁；正在輸入時不重畫 */
      var mae = document.activeElement;
      if (el.innerHTML && mae && el.contains(mae) && /^(INPUT|SELECT|TEXTAREA)$/.test(mae.tagName)) return;
      if (!el.__mx) { el.__mx = 1; el.addEventListener("click", mxClick); el.addEventListener("input", mxInput); el.addEventListener("change", mxInput);
        el.addEventListener("focusin", function (e) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) setTimeout(function () { try { e.target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) {} }, 320); }); }
      el.innerHTML = mxHTML();
    }
    if (name === "dcl" && !el.querySelector("iframe")) { el.innerHTML = lettersHTML(); document.body.classList.add("dcl-open"); }   /* B309T：只建一次，不重載；開著時先藏「放到主畫面」提示，免得蓋住返回鍵 */
    if (name === "mcode") el.innerHTML = mCodeHTML();
    if (name === "wallet" || name === "pass") { var awOn = !!el.querySelector(".aw"); el.classList.toggle("aw-l", awOn); el.classList.toggle("aw-t", awOn && !!document.getElementById("tk-test-banner")); if (awOn) el.style.setProperty("background", el.querySelector(".c14-tk") ? "#030304" : "#141413", "important"); else el.style.removeProperty("background") }
    if (name === "v2qr") { el.innerHTML = v2ZoomHTML(); v2Draw(el); }
    if (name === "bought") { var sh = sumHTML(); if (el.__sum !== sh) { el.classList.toggle("sum-still", !!el.__sum); el.__sum = sh; el.innerHTML = sh; } v2Draw(el); sumFx(el); n14ShowEarlier(el,name); }
    if (name === "done") { el.innerHTML = doneHTML(); n14ShowEarlier(el,name); el.classList.toggle("p14-on", !!el.querySelector(".p14")); var dq = $("#tkd-qr", el), dd = S.done || {}, dt = ticketById(dd.ticketId) || ticketsFor(dd.evId)[0]; if (dq && dt && dt.qr) drawQR(dq, dt.qr, 240); v2Draw(el); }
    if (name === "cxd" || name === "cxc") {   /* B279T：02／03 —— 正在輸入時不重畫（避免背景更新把鍵盤收掉、游標跳走） */
      var ae = document.activeElement;
      if (el.innerHTML && ae && el.contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)) return;
      if (!el.__cx9) { el.__cx9 = 1; el.addEventListener("click", cx9Click); el.addEventListener("input", cx9Input); el.addEventListener("change", cx9Input);
        /* B394T：卡包舊的 cx9-kb（鍵盤時付款列改 static＋這裡自己掛 visualViewport）拿掉，改由 FT 四頁統一處理 */
        el.addEventListener("focusin", function (e) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) setTimeout(function () { try { e.target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) {} }, 320); }); }
      if (name === "cxd") el.innerHTML = cx9DetailHTML(); else el.innerHTML = cx9CheckoutHTML();
    }
    if (name === "ppstaff") { if (PPS.cam && el.querySelector("#pps-cam")) ppsPaint(); else { el.innerHTML = staffHTML(); ppsCamStart(); } }
    if (/^(bought|wallet|pass|done)$/.test(name)) unLook();
    if (name === "mcode" || name === "bought") mqDraw(el);
    if (name === "pass") { var t = ticketById(S.sel); v2Draw(el); if (qrOf(t) && (isIn(t) || qrUnlocked(t.event))) drawQR($("#tkqr-" + cssId(t.id), el), qrOf(t), 240, isLive(t) ? "" : QR_IN); var tc = el.querySelector(".tk-tchip.on"); if (tc) { var ts = tc.parentNode; ts.scrollLeft = Math.max(0, tc.offsetLeft - (ts.clientWidth - tc.offsetWidth) / 2); } }
    n14Layer(el);
  }

  /* ---------- 票夾：一場活動一張卡 ---------- */
  function loginForm() {   /* 重畫時照手機記的那一步畫：驗證碼寄過了就直接給填 */
    var o = otpOpen(); setTimeout(otpTick, 0);
    return '<form><input class="tk-in" id="tk-em" aria-label="Email" aria-describedby="tk-lmsg" autocapitalize="none" spellcheck="false" type="email" inputmode="email" autocomplete="email" enterkeyhint="send" placeholder="你的 email" value="' + esc(o ? o.em : lsGet(K.email) || "") + '"' + (o ? ' readonly' : '') + '><div id="tk-otpwrap" style="display:' + (o ? 'block' : 'none') + '"><input class="tk-in" id="tk-otp" aria-label="' + o14L("6 位數驗證碼", "6-digit code") + '" aria-describedby="tk-lmsg" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" enterkeyhint="go" maxlength="96" placeholder="6 位數驗證碼"></div><div class="tk-msg' + (o ? ' ok' : '') + '" id="tk-lmsg" role="status">' + (o ? esc(otpSentTx(o.em)) : '') + '</div><button class="tk-btn p" id="tk-send" data-act="otp"' + (o ? ' style="display:none"' : '') + '>寄驗證碼給我</button><button class="tk-btn p" id="tk-login-btn" data-act="login" style="display:' + (o ? 'block' : 'none') + '">登入</button>' + otpReHTML("tk-re", !!o) + '</form>';
  }
  function loginCard(merch) { var html = '<details class="tk-login-fold" id="tk-login"><summary class="tk-login-sum"><span>已買過票？<b>用 email 找回你的票</b></span><i>›</i></summary><div class="tk-login-body"><p class="tk-login-hint">買過專輯會自動登入；沒有的話輸入 email，我們寄一組驗證碼給你（收朋友轉讓的票也用這個）。</p>' + loginForm() + '</div></details>'; return merch ? html.replace('class="tk-login-fold"', 'class="tk-login-fold" open').replace('已買過票？', '查看周邊訂單').replace('用 email 找回你的票', '使用購買時的 Email').replace('買過專輯會自動登入；沒有的話輸入 email，我們寄一組驗證碼給你（收朋友轉讓的票也用這個）。', '輸入購買時的 Email，收取驗證碼後查看訂單。') : html; }
  function footFor(ev) {
    var mine = ticketsFor(ev.id);
    if (mine.length) {
      var pendN = mine.filter(function (t) { return t.transferPending; }).length, outN = outFor(ev.id).length, usedN = S.tickets.filter(function (t) { return t.eventId === ev.id && t.status === "used"; }).length;
      var right = qrUnlocked(ev) ? '<span class="tk-chip o">出示入場 QR</span>' : '<span class="tk-chip g">開場前 ' + QR_LOCK_H + ' 小時出現 QR</span>';
      return '<div class="l">🎫 你有 ' + mine.length + ' 張票' + (pendN ? '<small class="tk-cnt-pend">' + pendN + ' 張轉讓中</small>' : '') + (outN ? '<small class="tk-cnt-out">已轉讓 ' + outN + ' 張</small>' : '') + (usedN ? '<small class="tk-cnt-out">已入場 ' + usedN + ' 張</small>' : '') + '</div>' + right;   // B410T
    }
    if (ev.tiers && ev.tiers.length) {
      var anyOn = ev.tiers.some(function (t) { return t.onSale && t.left !== 0; });
      if (!anyOn && ev.left === 0) return '<div class="l dim">全場售完</div><span class="tk-chip x">SOLD OUT</span>';
      if (anyOn) { var mp = Math.min.apply(null, ev.tiers.filter(function (t) { return t.onSale && t.left !== 0; }).map(function (t) { return +t.price || 0; }));
        return ev.tiers.length === 1 ? '<div class="l">' + esc(ev.tiers[0].name) + ' · NT$' + mp.toLocaleString("en-US") + '</div><button class="tk-chip o" data-act="open-buy" data-ev="' + esc(ev.id) + '">購買 ›</button>'
          : '<div class="l">' + ev.tiers.length + ' 種票 · NT$' + mp.toLocaleString("en-US") + ' 起</div><button class="tk-chip o" data-act="open-buy" data-ev="' + esc(ev.id) + '">選擇票種 ›</button>'; }
    }
    if (ev.onSale && ev.productKey && ev.left === 0) return '<div class="l dim">全場售完</div><span class="tk-chip x">SOLD OUT</span>';
    if (ev.onSale && ev.productKey) return '<div class="l dim">' + (ev.left != null && ev.left <= 20 ? "剩 " + ev.left + " 張" : "販售中") + '</div><button class="tk-chip o" data-act="buy" data-ev="' + esc(ev.id) + '">NT$' + esc(ev.price || "") + ' 購買</button>';
    return '<div class="l dim">' + esc(saleTx(sxEN())) + '</div>';   /* B575T：拿掉登入按鈕 */
  }
  function evCard(ev) {
    var k = evKind(ev), mine = ticketsFor(ev.id);
    var meta = hm(ev.startAt) + (ev.venue ? ' · ' + esc(ev.venue) : '') + '<br>自由入座' + (ev.capacity ? ' · ' + ev.capacity + ' 席' : '');
    return '<div class="tk-day"><i class="' + k.dot + '"></i><b>' + md(ev.startAt) + '</b><span>' + wk(ev.startAt) + '</span></div>' +
      '<div class="tk-ev ' + k.cls + '" role="button" tabindex="0" ' + (mine.length ? 'data-act="open-pass" data-id="' + esc(mine[0].id) + '"' : '') + '>' +
      '<div class="top"><div class="tk-poster"><b>' + k.lab + '</b></div><div><div class="n">' + esc(ev.name || "CHANCE") + '</div><div class="m">' + meta + '</div></div></div>' +
      '<div class="foot">' + footFor(ev) + '</div>' + ppFoot(ev, mine) + mFoot(ev, mine) + '</div>';
  }
  function ppFoot(ev, mine) {
    if (!mine.length || !(ev.photoPrice > 0) || ev.photoOnSale === false) return "";
    if (ppOwned(ev.id) || ppIncluded(ev.id)) return '<div class="foot pp"><div class="l">📸 生日牆合照</div><span class="tk-chip d">✓ ' + (ppOwned(ev.id) ? '已加購' : '票券已含') + '</span></div>';
    return '<div class="foot pp"><div class="l">📸 生日牆合照<small>在生日牆與 CHANCE 合照一次，成片全數下載</small></div><button class="tk-chip o" data-act="buy-pp" data-ev="' + esc(ev.id) + '">加購 NT$' + esc(ev.photoPrice) + '</button></div>';
  }
  /* B418T：票＋周邊一起買時，訂單的 amount 是整筆（含票價），mprice 才是周邊金額（後台照實存的）。單買周邊 amount＝周邊＋運費。分不出來就只寫「整筆訂單」 */
  function mAmtHTML(o, rp) {
    var en = sxEN(), whole = Number(o.amount || o.total) || 0, mp = Number(o.mprice) || 0, fee = Number(o.fee) || 0;
    if (o.merchOnly === false) return (mp ? '<small>' + (en ? "Merch " : "周邊 ") + nt(mp) + '</small>' : '') + (whole ? '<small class="tk-mrow-whole">' + (en ? "Whole order " : "整筆訂單 ") + nt(whole) + '</small>' : '');
    if (o.merchOnly === true) return whole ? '<small>' + (en ? "Merch " : "周邊 ") + nt(whole) + (fee ? (en ? " incl. shipping" : "（含運費）") : '') + '</small>' : '';
    if (whole) return '<small class="tk-mrow-whole">' + (en ? "Whole order " : "整筆訂單 ") + nt(whole) + '</small>';
    return rp && o.mode !== "ship" ? '<small>' + (en ? "Merch " : "周邊 ") + nt(rp.price * (Number(o.qty) || 1)) + '</small>' : '';
  }
  /* B422T（CÉON 11/04：只有五十份，不用 QR）：周邊訂單點一下放大，給服務台看。領取碼＝訂單編號後 6 碼，和列表、現場名單同一組 */
  /* B641T（CÉON 12/28「周邊下次也要有 QR」，11/04 的「不用 QR」作廢）：每筆現場領取的周邊有自己的 QR；領完換綠色留著 */
  function mQrHTML(o) {
    if (!o || !o.qr || o.mode === "ship" || o.status !== "paid") return "";
    var en = sxEN(), got = o.pickedAt;
    return '<div class="tk-mqr' + (got ? ' is-in' : '') + '"><canvas data-mq="' + esc(o.tradeNo) + '" width="600" height="600" role="img" aria-label="' + (en ? "Merch pickup QR" : "周邊領取 QR") + '"></canvas><b>' + (got ? (en ? "✓ Picked up " : "✓ 已領取 ") + esc(hm(got)) : en ? "Pickup QR" : "領取 QR") + '</b><span>' + (en ? "Code " : "領取碼 ") + esc(String(o.tradeNo).slice(-6)) + '</span></div>';
  }
  function mqDraw(el) { if (el) el.querySelectorAll("canvas[data-mq]").forEach(function (c) { var o = S.morders.filter(function (x) { return x.tradeNo === c.getAttribute("data-mq"); })[0]; if (o && o.qr) drawQR(c, o.qr, 300, o.pickedAt ? QR_IN : ""); }); }
  function mPickTx(o) { return o.pickedAt ? (sxEN() ? "Picked up " : "已領取 ") + md(o.pickedAt) + " " + hm(o.pickedAt) : sxEN() ? "Pick up at the event" : "活動當天現場領取"; }
  function mCodeHTML() {
    var en = sxEN(), o = S.morders.filter(function (x) { return x.tradeNo === S.mcode; })[0];
    var h = bar(en ? "Merch orders" : "周邊訂單", "ORDER");
    if (!o) return h + '<div class="tk-empty">' + (en ? "This order can’t be loaded right now. Please try again." : "暫時讀不到這筆訂單，請回上一頁再試一次。") + '</div>';
    if (o.status === "refunded") return h + '<div class="tk-empty">' + (en ? "This merch order has been refunded." : "這筆周邊訂單已退款。") + '</div>';   // B452T：退款後領取碼不再顯示
    var ship = o.mode === "ship", ev = eventById(o.eventId) || buyEvent(o.eventId) || {}, who = (o.ship && o.ship.name) || o.name || "";
    var rows = sumItems({ evId: o.eventId }, o).map(function (m) { return '<div class="r"><span>' + esc(m.label) + '</span><b>× ' + esc(m.qty) + '</b></div>'; }).join("");
    if (who) rows += '<div class="r"><span>' + (ship ? (en ? "Recipient" : "收件人") : (en ? "Pickup name" : "領取人")) + '</span><b>' + esc(who) + '</b></div>';
    rows += '<div class="r"><span>' + (en ? "Event" : "場次") + '</span><b>' + esc(md(ev.startAt)) + ' <span>' + esc(ev.name || "CHANCE") + '</span></b></div>';
    var mq = mQrHTML(o);
    if (mq) return h + '<div class="tk-mcode">' + mq + rows + '<p>' + (o.pickedAt ? (en ? "You’ve picked this up." : "這筆已經領過了。") : en ? "Show this QR to staff to pick up your merch." : "給工作人員掃這個 QR，就可以領周邊。") + '</p><p style="font-size:16px;opacity:.85">' + esc(refundTx()) + '</p></div>';
    return h + '<div class="tk-mcode"><div class="l">' + (ship ? (en ? "Order number" : "訂單編號") : (en ? "Pickup code" : "領取碼")) + '</div><div class="c">' + esc(ship ? String(o.tradeNo) : String(o.tradeNo).slice(-6)) + '</div>' + rows +   // B469T：寫「訂單編號」就顯示完整；「領取碼」照舊後 6 碼（CÉON 11/04 定，和現場名單同一組）
      '<p>' + (ship ? (o.shipped ? (en ? "Shipped. Tracking: " : "已寄出，追蹤號碼：") + esc(o.shipped.tracking) : (en ? "Ships after the event." : "活動後寄出。")) : (en ? "On the day, show your ticket QR at the long table beside Hall A (8F) to pick up." : "生日會當天，到8F A 廳旁長桌出示票券 QR 領取。")) + '</p><p style="font-size:14px;opacity:.78">' + esc(refundTx()) + '</p></div>';   /* B565T：領取跟其他地方同一句；退款寫信 */
  }
  /* ---------- B429T（CÉON 11/05）：我的票 A 版「黑白膠片票根」，只在 test.html。?tkb=0 看回舊票夾 ----------
     一個場次一張卡：場次用「名稱＋開演時間＋地點」認，不用訂單或 eventId（壓測每次都開新 id，舊資料也一樣）。
     只合併顯示；每張票自己的票號、QR、座位、轉讓、核銷狀態都不動。周邊的付款與領取分開判斷，後台沒給領取紀錄就一律待領取。 */
  var AW_ON = (function () { try { return !/[?&]tkb=0\b/.test(location.search) && !C.demo && localStorage.getItem("tk:bcal") !== "0"; } catch (e) { return false; } })();
  var AW_READY = false;   // 樣式到了才換新版。樣式慢或載不到時留在舊票夾，不出現半成品
  if (AW_ON) { (function () {
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = asset("ticket-a-wallet-test.css") + "?v=B563T";
    l.onload = function () { AW_READY = true; if (S.layers.indexOf("wallet") >= 0) renderLayer("wallet"); };
    document.head.appendChild(l);
    var f = document.createElement("link"); f.rel = "stylesheet"; f.href = "https://fonts.googleapis.com/css2?family=Inter:wght@500&family=Noto+Sans+TC:wght@400;700&display=swap"; document.head.appendChild(f);
  })(); }
  function awUse() { return AW_ON && AW_READY; }
  function awL(zh, en) { return sxEN() ? en : zh; }
  function awP2(n) { return ("0" + n).slice(-2); }
  function awParts(iso) { var d = tw(iso); return d ? { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay() } : null; }
  function awSub(ev) { return String(ev.name || "CHANCE").replace(/^CHANCE\s*/i, "") || String(ev.name || "CHANCE"); }
  function awDoor(ev) { if (is14(ev)) return ""; return (/生日/.test(ev.name || "") || /^meet-load-/.test(ev.id || "")) && hm(ev.startAt) === "14:30" ? "14:00" : ""; }
  function c14When(evId, st) {   /* 有好幾種票就寫最早的那一種 */
    var L = ticketsFor(evId).filter(isLive).map(function (t) { return t.tier; }), k = L.indexOf("vvip") >= 0 ? "vvip" : L.indexOf("vip") >= 0 ? "vip" : "ga";
    return (k === "vvip" ? o14L("15:40 前報到", "Check in by 15:40") : o14L(c14Doors(k) + " 進場", "Doors " + c14Doors(k))) + o14L("・", " · ") + o14L(st + " 開演", "Show " + st);
  }
  function awEv(id) { var t = S.tickets.filter(function (x) { return x.eventId === id; })[0] || (S.out || []).filter(function (x) { return x.eventId === id && x.event; })[0]; return Object.assign({ id: id }, eventById(id) || {}, (t && t.event) || {}); }
  function awKey(ev) {
    var nm = String(ev.name || "").replace(/\s+/g, "").toLowerCase(), ms = Date.parse(ev.startAt || ""), vn = String(ev.venue || "").replace(/\s+/g, "").replace(/[A-Za-z]廳$/, "").toLowerCase();
    return nm && !isNaN(ms) ? nm + "|" + ms + "|" + vn : "id:" + ev.id;
  }
  function awAllIds() { var m = {}; S.events.forEach(function (e) { m[e.id] = 1; }); S.tickets.concat(S.out || [], S.morders || []).forEach(function (x) { if (x.eventId) m[x.eventId] = 1; }); return Object.keys(m); }
  function awIds(id) { var k = awKey(awEv(id)), a = awAllIds().filter(function (x) { return awKey(awEv(x)) === k; }); if (a.indexOf(id) < 0) a.push(id); return a; }
  function awUniq(a) { var s = {}; return a.filter(function (t) { if (s[t.id]) return false; s[t.id] = 1; return true; }); }
  function awOrd(a, b) { return (a.transferPending ? 1 : 0) - (b.transferPending ? 1 : 0) || seatCmp(a, b) || (parseInt(a.seat, 10) || 1e9) - (parseInt(b.seat, 10) || 1e9) || String(a.id).localeCompare(String(b.id)); }
  function awLive(id) { var ids = awIds(id); return awUniq(validTickets().filter(function (t) { return ids.indexOf(t.eventId) >= 0; })).sort(awOrd); }
  function awShow(id) { var ids = awIds(id); return awUniq(S.tickets.filter(function (t) { return isShown(t) && ids.indexOf(t.eventId) >= 0; })).sort(awOrd); }   /* B641T：還沒入場＋已入場，順序固定 */
  function awGroups() {
    var g = {}, out = [];
    S.tickets.filter(isShown).forEach(function (t) { var ev = awEv(t.eventId), k = awKey(ev); if (!g[k]) { g[k] = { key: k, id: t.eventId, ev: ev }; out.push(g[k]); } else if (eventById(t.eventId) && !eventById(g[k].id)) { g[k].id = t.eventId; g[k].ev = ev; } });
    var rank = function (x) { return v2EvOk(x.id, x.ev) && !/^meet-load-/.test(x.id) ? 0 : /^meet-load-/.test(x.id) ? 2 : 1; };
    return out.sort(function (a, b) { return rank(a) - rank(b) || String(a.ev.startAt || "").localeCompare(String(b.ev.startAt || "")); });
  }
  function awPay(o) { var s = o.status; if (!s || s === "paid") return { c: "paid", n: awL("已付款", "Paid") }; if (s === "refunded") return { c: "refunded", n: awL("已退款", "Refunded") }; return { c: "unpaid", n: awL("未付款", "Not paid") }; }
  function awPick(o) { if (awPay(o).c !== "paid") return ""; if (o.mode === "ship") return o.shipped ? awL("已寄出", "Shipped") : awL("待寄出", "To ship"); return (o.pickedAt || o.receivedAt) ? awL("已領取", "Picked up") : awL("待領取", "To pick up"); }   // 只認後台明確記錄，付款不算領取
  function awMerch(id) {
    var ids = awIds(id), g = {}, out = [];
    S.morders.filter(function (o) { return ids.indexOf(o.eventId) >= 0; }).forEach(function (o) {
      if (!mInfo(o.eventId)) mEnsure(o.eventId);
      var p = awPay(o), k = [o.code, o.mode, p.c, awPick(o)].join("|"), mi = mInfo(o.eventId), it = mi && mi.m.items ? mi.m.items[o.code] : null, q = Number(o.qty) || 1, rp = mi ? mResolve(mi, o.code) : null, unit = (rp && rp.price) || (it && it.price) || 0;
      if (!g[k]) { g[k] = { label: mLbl(o.eventId, o.code), q: 0, sum: 0, img: sumItems({ evId: o.eventId }, o)[0].img, pay: p.n, pick: awPick(o), ship: o.mode === "ship", set: Number((/一組\s*(\d+)\s*張/.exec((it && it.name) || "") || [])[1]) || 0, tr: [] }; out.push(g[k]); }
      if (o.qr && o.mode !== "ship") (g[k].nos = g[k].nos || []).push(o); g[k].q += q; g[k].sum += Number(o.mprice) || unit * q; if (o.shipped && o.shipped.tracking) g[k].tr.push(o.shipped.tracking);
    });
    return out;
  }
  function awMsum(m) { if (!m.length) return ""; var st = m.map(function (x) { return x.pick || x.pay; }).filter(function (x, i, a) { return a.indexOf(x) === i; }); return m.map(function (x) { return (sxEN() ? sxTr(x.label) : x.label) + " × " + x.q; }).join(sxEN() ? ", " : "、")   /* B563T：英文模式周邊名稱也翻 */ + (st.length === 1 ? "・" + st[0] : ""); }
  /* Group the wallet by admission tier, keeping all merchandise actions once
     per event. Each row opens an existing pass; it never creates a new code. */
  function n14Index(g) {
    var ev = g.ev, d = n14Date(ev), groups = new Map(), all = awShow(g.id);
    all.forEach(function (t) {
      var k = t.tier || "";
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(t);
    });
    var rank = function (k) { return k === "vvip" ? 0 : k === "vip" ? 1 : 2; };
    var lines = Array.from(groups.keys()).sort(function (a, b) {
      var eligible = function (k) { return groups.get(k).some(isLive) ? 0 : 1; };
      return eligible(a) - eligible(b) || rank(a) - rank(b);
    });
    var day = d.year ? d.year + "." + d.date + (sxEN() ? " " + d.day : "（" + d.day.slice(-1) + "）") : d.day;
    var when = d.time ? esc(d.time) + o14L(" 開演", " Show") : "";
    return '<section class="n14-index' + (groups.size > 1 ? ' many' : '') + '" aria-label="' + o14L("演唱會票券", "Concert tickets") + '">' +
      '<div class="n14-when"><p><b>' + esc(day) + '</b><span>' + when + '</span></p><p>' + esc(n14Place(ev)) + '</p></div>' +
      lines.map(function (k) {
        var list = groups.get(k), live = list.filter(isLive);
        var issued = live.filter(function (p) { return n14HasCode(p) && !p.transferPending; });
        var first = issued[0] || live[0] || list[0];
        var name = r14Tn(k, first.tierName) || o14L("入場票", "Admission");
        var img = /^(vvip|vip|ga)$/.test(k) ? "shop-assets/concert-0214/collector/" + k + (k === "vip" ? ".webp?v=2" : ".webp?v=1") : C14.photo;
        var count = o14L(list.length + " 張", list.length === 1 ? "1 ticket" : list.length + " tickets");
        var done = !live.length, waiting = !issued.length || !qrUnlocked(ev);
        var transfer = live.filter(function (t) { return t.transferPending; }).length;
        var hour = k === "vvip" ? o14L("15:40 前報到", "Arrive by 15:40") :
          c14Doors(k) ? o14L(c14Doors(k) + " 進場", "Doors " + c14Doors(k)) : when;
        var action = done || waiting ? o14L("查看票券", "View ticket") : o14L("出示 QR", "Show QR");
        var state = [], through = list.filter(isIn).length;
        if (through) state.push(o14L("已入場 " + through + " 張", through + " admitted"));
        if (transfer) state.push(o14L(transfer + " 張轉讓中", transfer + " transferring"));
        if (waiting && !done && transfer !== live.length) state.push(o14L("QR 準備中", "QR pending"));
        var label = [name, count, done ? "" : hour].concat(state, action).filter(Boolean).join(" · ");
        return '<article class="aw-card n14-stub t-' + esc(k) + '" data-tier="' + esc(k) + '">' +
          '<button type="button" class="cb-go" data-act="' + (g.shop ? "open-mine-pass" : "open-pass") + '" data-id="' + esc(first.id) + '" aria-label="' + esc(label) + '">' +
          '<span class="n14-pic n14-wallet-art"><b>' + esc(name) + '</b><span aria-hidden="true" style="background-image:url(' + esc(asset(img)) + ')"></span></span>' +
          '<span class="n14-index-meta"><span class="n14-count"><b>' + count + '</b>' +
          (done ? '' : '<span>' + esc(hour) + '</span>') +
          (state.length ? '<strong>' + esc(state.join(" · ")) + '</strong>' : '') + '</span>' +
          '<span class="n14-cta' + (done || waiting ? ' quiet' : '') + '">' + action + ' <i aria-hidden="true">→</i></span></span></button></article>';
      }).join("") + '</section>';
  }
  function awHead(on) {
    return '<div class="aw"><div class="aw-top"><button type="button" class="aw-logo" data-act="back" aria-label="' + awL("返回", "Back") + '"><i aria-hidden="true">‹</i>' + awL("返回", "Back") + '</button><button type="button" class="n14-extra" data-act="menu">' + awL("更多", "More") + '</button><h1 class="aw-h1">' + awL("我的票", "My tickets") + '</h1></div>' +
      '<div class="aw-seg"><button type="button" class="' + (on === "t" ? "on" : "") + '" data-act="wtab" aria-pressed="' + (on === "t") + '" data-w="t">' + awL("票券", "Tickets") + '</button><button type="button" class="' + (on === "m" ? "on" : "") + '" data-act="wtab" aria-pressed="' + (on === "m") + '" data-w="m">' + awL("周邊訂單", "Merch orders") + '</button></div></div>';
  }
  function awCard(g) {
    var ev = g.ev, p0 = awParts(ev.startAt), p = p0 || {}, en = sxEN(), N = awShow(g.id).length,   /* B563T：p0 沒有＝這場沒有（或讀不出）開演時間 */ art = v2EvOk(g.id, ev), door = awDoor(ev), st = hm(ev.startAt), m = awMerch(g.id), open = !!(S.awOpen || {})[g.key];
    /* B561T（CÉON 11/14 選 Figma B）：票夾卡＝整張海報不裁切＋酒紅票根，跟 SHOP「我的票」同一套 */
    var first = (awLive(g.id)[0] || awShow(g.id)[0] || {}).id, wkd = en ? " · " + "SUN MON TUE WED THU FRI SAT".split(" ")[p.w] : "（" + "日一二三四五六".charAt(p.w) + "）";
    var h;
    if (is14(g.id)) { h = n14Index(g); } else {
      var ph = is14(g.id) ? c14Poster() : art ? '<img src="' + esc(asset(V2_ART)) + '" alt="">' : '<b class="cb-nm">' + esc(ev.name || "CHANCE") + '</b>';
      h = '<article class="aw-card aw-cb" role="button" tabindex="0" data-act="open-pass" data-id="' + esc(first) + '" data-ev="' + esc(g.id) + '" data-key="' + esc(g.key) + '"><div class="cb-ph' + (is14(g.id) ? ' c14-ph' : art ? '' : ' no') + '">' + ph + '</div>' +
        '<div class="cb-st"><span class="cb-k">ENTRY PASS</span><div class="cb-r1"><div class="cb-d">' + (p0 ? '<b>' + awP2(p.m + 1) + '.' + awP2(p.d) + '</b><span>' + p.y + wkd + '</span>' : '<b class="tba">' + awL("日期待公布", "Date TBA") + '</b>') + '</div><div class="cb-t"><b>' + esc(ev.venue || "") + '</b><span>' + (!p0 ? "" : is14(g.id) ? esc(c14When(g.id, st)) : door ? door + awL(" 入場・", " doors · ") + st + awL(" 開始", " start") : st + awL(" 開始", " start")) + '</span></div></div>' +   /* B563T：沒有開演時間時寫「日期待公布」，不印出 aN.ed／undefined */
        '<div class="cb-r2"><b class="cb-n">' + N + '<small>' + awL("張票", N > 1 ? "tickets" : "ticket") + '</small></b>';
      var sib = sibsFor(g.id), pend = sib.filter(function (t) { return t.transferPending && isLive(t); }), oth = sib.filter(function (t) { return !isLive(t); }), cnt = {}, ord = [];
      oth.forEach(function (t) { var n = tStat(t).n; if (!cnt[n]) { cnt[n] = 0; ord.push(n); } cnt[n]++; });
      var nIn = awShow(g.id).filter(isIn).length, nLv = N - nIn;   /* B641T：張數不會因為入場變少，另外寫幾張已入場 */
      if (nIn) { delete cnt[tStat({ status: "used" }).n]; ord = ord.filter(function (n) { return cnt[n]; }); }
      var stay = nIn ? '<p class="cb-in">' + (nLv ? awL("已入場 " + nIn + " 張，還有 " + nLv + " 張沒入場", nIn + " admitted, " + nLv + " to go") : awL("✓ " + (N > 1 ? N + " 張都" : "") + "已入場", N > 1 ? "✓ All " + N + " admitted" : "✓ Admitted")) + '</p>' : '';
      var line = (pend.length ? [awL(pend.length + " 張轉讓中", pend.length + " transferring")] : []).concat(ord.map(function (n) { return awL(n + " " + cnt[n] + " 張", n + " " + cnt[n]); })).join("・");
      h += '<button type="button" class="cb-go" data-act="open-pass" data-id="' + esc(first) + '">' + awL("出示 QR →", "Show QR →") /* B563T（CÉON 11/14）：按鈕到處都叫「出示 QR」 */ + '</button></div>';
      h += stay;
      if (line) h += '<button type="button" class="cb-x" data-act="open-pass" data-id="' + esc((pend[0] || oth.filter(function (t) { return !isIn(t); })[0]).id) + '">' + esc(line) + ' ›</button>';
      h += '</div></article>';
    }
    if (m.length) {
      h += '<button type="button" class="aw-mr" data-act="a-mx" data-key="' + esc(g.key) + '" aria-expanded="' + open + '"><b>' + awL("周邊領取明細", "Merch pickup") + '</b><span>' + esc(awMsum(m)) + '</span><i aria-hidden="true">' + (open ? "−" : "＋") + '</i></button>';
      if (open) h += '<div class="aw-mp">' + m.map(function (x) {
        var d = [awL(x.q + " 組" + (x.set ? "（" + x.q * x.set + " 張）" : ""), "× " + x.q), x.sum ? "NT$" + x.sum.toLocaleString("en-US") : ""].filter(Boolean).join("  ・  ");
        var how = x.pick ? x.pick + "  ・  " + (x.ship ? (x.tr.length ? awL("追蹤 ", "Tracking ") + esc(x.tr.join("、")) : awL("活動後寄出", "Ships after the event")) : awL("活動當天現場領取", "Pick up at the event")) : "";
        return '<div class="aw-mi">' + (x.img ? '<img src="' + esc(x.img) + '" alt="">' : '<i class="im"></i>') + '<b>' + esc(x.label) + '</b><span>' + esc(d) + '</span><em>' + esc(x.pay) + '</em></div>' + (how ? '<div class="aw-pk">' + how + '</div>' : '') + (x.nos || []).map(function (o, i) { return '<button type="button" class="aw-mq' + (o.pickedAt ? ' is-in' : '') + '" data-act="m-code" data-id="' + esc(o.tradeNo) + '">' + (o.pickedAt ? awL("✓ 已領取", "✓ Picked up") : awL("出示領取 QR", "Show pickup QR")) + (x.nos.length > 1 ? "（" + (i + 1) + "／" + x.nos.length + "）" : "") + '</button>'; }).join("");
      }).join("") + '</div>';
    }
    return h;
  }
  function awPastHTML() {
    var pt = pastTickets().filter(function (t) { return !isShown(t); }).concat(outFor(null).filter(function (t) { return !awShow(t.eventId).length; })); if (!pt.length) return "";   /* B638T：整場的票都送出去了，也要查得到送給誰、什麼時候 */
    return '<div class="aw-past"><h3>' + awL("過往票券", "Past tickets") + '</h3>' + pt.map(function (t) {
      var ev = t.event || {}, s = t.status === "used" ? awL("已入場 ", "Used ") + hm(t.usedAt) : tStat(t).n;
      return '<button type="button" class="aw-pr" data-act="open-pass" data-id="' + esc(t.id) + '"><b>' + esc(ev.name || t.id) + (t.seatId ? ' ' + esc(seatTag(t)) : is14(t.eventId) ? ' ' + esc(r14Tn(t.tier, t.tierName)) : '') + '</b><span>' + esc(md(ev.startAt)) + '・' + esc(s) + ' ›</span></button>';
    }).join("") + '</div>';
  }
  /* Pending payment is independent of the wallet feed. A partial delivery
     cannot become an empty-wallet sales prompt or another charge. */
  function n14WalletDelivery() {
    if (C.demo || !S.session || !n14CurrentSession() || S.walletMerch) return null;
    var u = n14Pending("meet-20270214"), pin = u && lastOrder(u.evId);
    return pin && pin.no === u.no && n14SameOrder(pin) ? { u:u, pin:pin } : null;
  }
  function n14ReviewCopy(pin, review) {
    var need = Number(pin.tq || 1);
    var checked = review.seen.size + review.sent === need, tier = r14Tn(pin.tier, ({ vvip:"1V1 席", vip:"前區", ga:"後區" })[pin.tier]);
    var label = checked ? (review.sent ? o14L("我已核對持有與轉出張數", "I verified both counts") : o14L("我已核對，票已收齊", "I received all my tickets")) : o14L("更新進度", "Check status");
    var note = checked ? o14L("確認收齊再點下方按鈕。這不會核銷入場。", "Confirm only if you have all your tickets. This does not check you in.") :
      o14L("請打開票券，逐張核對入場 QR。請勿重複付款。","Open each ticket and check its QR. Do not pay again.");
    var toRead = need - review.seen.size - review.sent;
    if (toRead && review.seen.size) {
      note = o14L("還有 " + toRead + " 張要核對。請打開剩下的票，確認入場 QR。請勿重複付款。",
        "Check " + toRead + " more " + (toRead === 1 ? "ticket" : "tickets") + " and the entry QR. Do not pay again.");
    }
    if (review.sent) {
      var held = need - review.sent;
      note = o14L("手上 " + held + " 張，已轉出 " + review.sent + " 張。" +
        (checked ? "確認張數相符再按，不會核銷入場。" : "請逐張查看手上的入場 QR。"),
        "Held: " + held + " · Transferred: " + review.sent + ". " +
        (checked ? "Check the counts. This does not check you in." : "Open each remaining ticket and check its QR."));
    }
    return { title:o14L("已付款 · ", "Paid · ") + tier + " × " + need + (Number(pin.amt) > 0 ? " · NT$" + Number(pin.amt).toLocaleString("en-US") : ""), label:label, note:note, checked:checked };
  }
  // Direct show-ticket keeps its single Back step to SHOP. Only an unresolved
  // delivery that was actually viewed can offer a receipt check here.
  function n14QuickReview(page) {
    if (!page || !page.__backToShop || page.__reviewed || Date.now() - page.__backToShop > 6300 ||
        document.hidden || S.layers.length || ovTop() || !document.querySelector("#screen-merch.active .sv14")) return;
    var d = n14WalletDelivery(), review = d && d.u.confirmed && n14ReceiptReview && n14ReviewFor(d.pin,n14ReceiptReview.status);
    if (!review || !review.seen.has(page.__seenPass)) return;
    var copy = n14ReviewCopy(d.pin,review);
    page.__reviewed = true;
    var label = copy.checked ? copy.label : o14L("繼續核對其他票券","Review remaining tickets");
    var choice = copy.checked ? "n14-confirm-received" : "n14-review-more";
    sheet('<h3>' + esc(copy.title) + '</h3><p class="tk-hint" style="font-size:17px!important;line-height:1.55">' +
      esc(copy.note) + '</p><div class="tk-menu" style="margin-top:14px"><button type="button" data-act="' +
      choice + '">' + esc(label) + '</button><button type="button" data-sact="close">' + o14L("稍後核對","Later") + '</button></div>');
    var rev = sheetRevision;
    sheetEl.querySelector('[data-act="' + choice + '"]').onclick = function (event) {
      event.stopPropagation();
      if (rev !== sheetRevision || ovTop() !== sheetEl) return;
      if (copy.checked) return n14ConfirmReceived(this, rev);
      closeSheet(); S.tab = "up"; openLayer("wallet");
    };
  }
  function n14DeliveryHTML() {
    var info = n14WalletDelivery();
    if (!info) return "";
    var pin = info.pin, u = info.u, need = Number(pin.tq || 1), missing = 0;
    if (u.confirmed && !S.stale && Number.isSafeInteger(need) && need > 1) {
      var seen = new Set(), known = S.done && S.done.orderNo === pin.no && S.ost && S.ost.ticketIds;
      ticketsFor(pin.evId).forEach(function (t) {
        if (!t.id || !n14HasCode(t) || t.status !== "valid" || t.expired || t.transferPending || t.buy && t.buy.given || pin.tier && t.tier !== pin.tier) return;
        var refs = [t.orderNo,t.tradeNo,t.buy && t.buy.orderNo,t.buy && t.buy.tradeNo].filter(Boolean);
        if (refs.some(function (id) { return id !== pin.no; })) return;
        if (Array.isArray(known) ? known.indexOf(t.id) >= 0 : refs.length) seen.add(t.id);
      });
      if (seen.size && seen.size < need) missing = need - seen.size;
    }
    var review = u.confirmed && n14ReceiptReview && n14ReviewFor(pin,n14ReceiptReview.status);
    if (review) {
      var copy = n14ReviewCopy(pin,review);
      return '<section class="n14-reconcile" role="status"><strong>' + esc(copy.title) +
        '</strong><p>' + esc(copy.note) + '</p><button type="button" data-act="' + (copy.checked ? "n14-confirm-received" : "n14-reconcile-check") + '">' + esc(copy.label) + '</button></section>';
    }
    // Partial or unlinked orders can be transferred, used or returned. Do not
    // promise another delivery. A missing count requires an exact reference.
    var tier = r14Tn(pin.tier, ({vvip:"1V1 席",vip:"前區",ga:"後區"})[pin.tier]);
    var summary = tier && n14Count(pin.tq) ? " · " + tier + " × " + need : "";
    if (n14Count(pin.amt)) summary += " · NT$" + Number(pin.amt).toLocaleString("en-US");
    var heading = (u.confirmed ? o14L("已收到付款", "Payment received") :
      o14L("正在確認上筆付款", "Checking your last payment")) + summary;
    var note = missing ? o14L("還有 " + missing + " 張未核對。請先查看票券與轉讓紀錄，勿重複付款。",
      missing + (missing === 1 ? " ticket needs checking." : " tickets need checking.") + " Check tickets and transfers. Do not pay again.") :
      u.confirmed ? o14L("請核對票種、張數與轉讓紀錄。若有缺票，請先更新進度，勿重複付款。",
        "Check ticket types, counts and transfers. If a ticket is missing, refresh first. Do not pay again.") :
      o14L("請更新進度，勿登出或換裝置重付。","Refresh the status. Don’t sign out or pay on another device.");
    return '<section class="n14-reconcile" role="status"><strong>' + esc(heading) + '</strong><p>' + esc(note) +
      '</p><button type="button" data-act="n14-reconcile-check">' + o14L("更新進度","Check status") + '</button>' +
      '<details class="n14-help"><summary>' + o14L("查看訂單編號與客服", "Order number and support") + '</summary><p>' +
      o14L("訂單編號 ", "Order no. ") + '<b>' + esc(pin.no) + '</b><br>' + o14L("請提供訂單編號，勿寄卡號或 QR。", "Send only the order number. Never send card details or a QR.") +
      '<br><a href="mailto:' + esc(R14M) + '">' + esc(R14M) + '</a></p></details></section>';
  }
  var n14DeliveryWatch = null;
  function n14FollowDelivery() {
    var d = n14WalletDelivery();
    if (!d || S.layers[S.layers.length-1] !== "wallet" || document.hidden) return;
    if (n14DeliveryWatch && n14DeliveryWatch.no === d.pin.no && n14DeliveryWatch.session === S.session) return;
    var job = n14DeliveryWatch = { no:d.pin.no, session:S.session, tries:0 };
    function active() {
      var info = n14WalletDelivery();
      return n14DeliveryWatch === job && S.session === job.session && !document.hidden &&
        S.layers[S.layers.length-1] === "wallet" && info && info.pin.no === job.no;
    }
    function finish() { if (n14DeliveryWatch === job) n14DeliveryWatch = null; }
    function poll() {
      if (!active()) return finish();
      var before = n14DeliveryHTML(), ids = ticketsFor(d.pin.evId).map(function(t){ return [t.id,t.status,!!t.qr]; });
      Promise.all([orderStatus(d.pin.evId,5000),loadMine(true,true)]).then(function (result) {
        if (!active()) return finish();
        var os = result[0], fresh = result[1] === true && !S.stale;
        if (os && n14AcceptStatus(os,d.pin)) {
          if (os.payFailed && !os.paid || os.paid && (os.dup || os.late)) {
            finish(); n14CheckSent(d.pin.evId); return;
          }
          if (n14ReceiptReview && n14ReceiptReview.no === d.pin.no && !n14ReviewFor(d.pin,os)) n14ReceiptReview = null;
          if (fresh && os.paid && os.ticket === "issued") n14RecordReview(d.pin,os,null);
          if (fresh && os.paid && os.ticket === "issued" && n14ViewedOrder(d.pin,os)) {
            n14ClearSent(job.no); finish(); renderLayer("wallet"); return;
          }
        }
        var updated = ticketsFor(d.pin.evId).map(function(t){ return [t.id,t.status,!!t.qr]; });
        if (before !== n14DeliveryHTML() || JSON.stringify(updated) !== JSON.stringify(ids)) renderLayer("wallet");
        if (active() && ++job.tries < 12) setTimeout(poll, Math.min(18000,4000+2500*job.tries));
        else finish();
      },finish);
    }
    setTimeout(poll,4000);
  }
  function awHomeHTML() {
    var gs = awGroups(), delivery = n14DeliveryHTML();
    return awHead("t") + '<div class="aw">' + n14PriorSlot() + delivery + mineNote() /* B563T：連不上時說明＋重試 */ + (gs.length ? gs.map(awCard).join("") : delivery ? "" : '<div class="tk-empty">' + awL("沒有即將到來的票。", "No upcoming tickets.") + '</div>') + awPastHTML() + '<button type="button" class="aw-more" data-act="menu">' + awL("加入或更新票券、入場須知", "Add, refresh & entry info") + '</button></div>';
  }
  function awOk() { return (awUse() && !S.loading || AW_ON && S.tickets.some(function (t) { return is14(t.eventId) && isShown(t); })) && !S.walletMerch && (validTickets().length > 0 || pastTickets().length > 0 || outFor(null).length > 0); }
  function awBack() { return '<button type="button" class="aw-back tk-back" data-act="back"><span class="chev" aria-hidden="true">‹</span>' + awL("返回", "Back") + '</button><span class="aw-sk">THE SKY</span>'; }   /* B554T：跟其他頁一樣的金框返回鍵 */
  /* B430T（CÉON 11/05）：票券只有一頁：大張票、QR 在票上、左右滑換票；點 QR 放大；轉讓等放在票下方 */
  function n14InCount(tickets) {
    var count = tickets.filter(isIn).length;
    return count ? '<span class="n14-entered">' + o14L("已入場 " + count + " 張", count + " admitted") + '</span>' : "";
  }
  function awPager(t) {
    if (!isShown(t)) return "";
    var L = awShow(t.eventId), i = L.map(function (x) { return x.id; }).indexOf(t.id), n = L.length; if (is14(t.eventId) && n < 2) return ""; var txt = is14(t.eventId) ? awL('<i class="n14-unit">第 </i>' + (i + 1) + " / " + n + '<i class="n14-unit"> 張</i>', (i + 1) + " / " + n) : awL("第 " + (i + 1) + " / " + n + " 張", "Ticket " + (i + 1) + " of " + n) + (t.seatId ? " · " + esc(seatTag(t)) : is14(t.eventId) ? "" : t.seat ? " · No." + esc(t.seat) : "");
    if (is14(t.eventId)) txt += n14InCount(L);
    return '<div class="aw-pg">' + (n > 1 ? '<button type="button" data-act="pass-step" data-d="-1" aria-label="' + awL("上一張", "Previous ticket") + '"' + (i <= 0 ? " disabled" : "") + '>‹</button>' : '') + '<span aria-live="polite">' + txt + '</span>' + (n > 1 ? '<button type="button" data-act="pass-step" data-d="1" aria-label="' + awL("下一張", "Next ticket") + '"' + (i >= n - 1 ? " disabled" : "") + '>›</button>' : '') + '</div>';
  }
  function awOthers(t) {
    var o = sibsFor(t.eventId).filter(function (x) { return !isShown(x) && x.id !== t.id; });
    var live = isShown(t) ? [] : (awLive(t.eventId).length ? awLive(t.eventId) : awShow(t.eventId)).slice(0, 1);
    if (!o.length && !live.length) return "";
    return '<div class="aw-past"><h3>' + awL("其他票", "Other tickets") + '</h3>' + live.concat(o).map(function (x) { return '<button type="button" class="aw-pr" data-act="pass-jump" data-id="' + esc(x.id) + '"><b>' + (x.seatId ? esc(seatTag(x)) : is14(x.eventId) ? esc(x.tierName || x.id) : x.seat ? 'No.' + esc(x.seat) : esc(x.id)) + '</b><span>' + esc(tStat(x).n) + ' ›</span></button>'; }).join("") + '</div>';
  }
  function walletHTML() {
    if (awOk()) return awHomeHTML();
    var h = "";
    if (awUse()) h = awHead(S.walletMerch ? "m" : "t") + '<div style="height:14px"></div>';
    else {
    h = bar("SHOP", S.walletMerch ? "ORDERS" : "TICKETS", { act: "menu", label: "更多", icon: "···" });
    h += '<div class="tk-hd"' + (S.walletMerch ? ' data-merch-wallet="1"' : '') + '><div class="tk-eyebrow">My Wallet</div><div class="tk-h1 tk-serif">我的票</div></div>';
    /* B359T：「我的票」一個地方，分「票券」「周邊訂單」兩頁 */
    h += '<div class="tk-seg tk-wtabs"><button class="' + (S.walletMerch ? "" : "on") + '" data-act="wtab" data-w="t">票券</button><button class="' + (S.walletMerch ? "on" : "") + '" data-act="wtab" data-w="m">周邊訂單</button></div>';
    }
    var delivery = n14DeliveryHTML();
    h += (S.walletMerch ? "" : n14PriorSlot()) + delivery + mineNote();   /* B563T：登入過期／連不上 → 最上面一行說明（連不上時有「重試」） */
    if (S.walletMerch && S.session && n14Reads.merchFailed && S.morders.length)
      h += '<div class="tk-mnote" role="status">' + awL("更新失敗。以下為上次的周邊訂單。", "Could not refresh. Showing saved orders.") + '<button data-act="mine-retry">' + awL("更新", "Refresh") + '</button></div>';
    if (S.walletMerch && (S.morders.length || (S.justBoughtM && Date.now() - S.justBoughtM.at < 90e3))) {
      var jm = S.justBoughtM; if (!(jm && Date.now() - jm.at < 90e3)) jm = S.justBoughtM = null;   // B418T：「購買成功」改在摘要頁；這裡只留最新那筆的金框
      h += S.morders.filter(function (o) { return o.status !== "refunded"; }).sort(function (a, b) { return String(b.paidAt || "").localeCompare(String(a.paidAt || "")); }).map(function (o, idx) {
        var ev = eventById(o.eventId) || buyEvent(o.eventId) || {};
        var st = o.mode === "ship" ? (o.shipped ? "已寄出・追蹤 " + o.shipped.tracking : "活動後寄出") : mPickTx(o);
        var mi2 = mInfo(o.eventId), it2 = mi2 && mi2.m && mi2.m.items ? mi2.m.items[o.code] || mi2.m.items[String(o.code || "")[0]] : null;
        var rp2 = mi2 ? mResolve(mi2, o.code) : null, amt2 = mAmtHTML(o, rp2);   // B381T：訂單卡寫金額（寄送含運費要後台給，沒有就不猜）。B418T：寫清楚是周邊金額還是整筆訂單
        var enR = sxEN(), who2 = o.ship && o.ship.name ? String(o.ship.name).trim() : "", no2 = o.mode === "ship" ? String(o.tradeNo || "") : String(o.tradeNo || "").slice(-6);   // B469T：寄送單顯示完整訂單編號，現場領取顯示領取碼   // B383T：第二行寫數量、領取人／收件人（後台有給才寫）、短訂單號（tradeNo 後 6 碼）
        var dt2 = ["× " + (Number(o.qty) || 1), who2 ? (o.mode === "ship" ? (enR ? "Recipient " : "收件人 ") : (enR ? "Pickup " : "領取人 ")) + esc(who2) : ""].filter(Boolean).join(enR ? " · " : "・");   // 短訂單號放右欄金額下面，左欄 393px 才不會折行
        return '<div class="tk-mrow' + (idx === 0 && jm ? ' new' : '') + '"' + (o.tradeNo ? ' role="button" tabindex="0" data-act="m-code" data-id="' + esc(o.tradeNo) + '"' : '') + '>' + (it2 && it2.img ? '<img class="tk-mrow-im" src="' + esc(asset(it2.img)) + '" alt="">' : '') + '<div class="tk-mrow-tx"><b>' + esc(mLbl(o.eventId, o.code)) + '</b><span class="tk-mrow-dt">' + dt2 + '</span><span>' + esc(ev.name || "CHANCE") + '</span><span>' + esc(st) + '</span></div><em>✓ 已付款' + amt2 + (no2 ? '<small class="tk-mrow-no">' + (o.mode === "ship" ? (enR ? "Order " : "訂單 ") : (o.qr ? (o.pickedAt ? (enR ? "Picked up " : "已領取 ") : (enR ? "Show QR " : "出示 QR ")) : (enR ? "Pickup code " : "領取碼 "))) + (o.qr && o.mode !== "ship" ? "" : esc(no2)) + ' ›</small>' : '') + '</em></div>';
      }).join("");
      if (!S.morders.length) h += '<div class="tk-empty">付款與訂單已確認，訂單清單暫時無法載入，請稍後重新查看。</div>';
      return h;
    }
    // B225T：票夾只放「你擁有的」；還沒有票就是空白頁，賣票交給 SHOP
    var mineEv = upcoming().filter(function (ev) { return ticketsFor(ev.id).length; });
    var hasPast = pastTickets().length > 0;
    if (S.walletMerch || (!mineEv.length && !hasPast)) {
      if (S.loading) return h + '<div class="tk-empty" role="status">' + awL("載入中…", "Loading…") + '</div>';
      if (S.walletMerch) {
        if (S.session && n14Reads.merchFailed) h += '<div class="tk-empty" role="status">' + awL("暫時無法取得周邊訂單，請再試一次。", "Merch orders are unavailable. Please try again.") + '</div>';
        else h += '<div class="tk-empty">' + ((!S.session && !unlockCreds()) ? awL("用購買時的 Email 查看周邊訂單。", "Sign in with the email you used to order.") : awL("這個帳號還沒有周邊訂單。若已付款，請更新訂單或確認登入的 Email。", "No merch orders yet. If you’ve paid, refresh or check the email you signed in with.")) + '</div>';
        if (!S.session && !unlockCreds()) h += loginCard(S.walletMerch);
        else h += '<button type="button" class="tkw-add n14-order-retry" data-act="mine-retry">' + awL("更新周邊訂單", "Refresh orders") + '</button>';
        return h;
      }
      var sale = upcoming().filter(function (ev) { return ev.onSale !== false; })[0];
      var noSay = (S.expired && !S.session) || (S.stale && !!S.session);   /* B563T：登入過期／連不上時不說「還沒有票」（上面那一行已經說明）；過期時登入欄直接打開 */
      var addB = '<button type="button" class="tkb-cta ghost wide tkw-add" data-act="add">' + (sxEN() ? "+ Add a ticket from a friend" : "＋ 加入朋友送的票") + '</button>';
      if (!S.session && !unlockCreds()) return h + '<div class="tkw-in"><h2>' + (sxEN() ? "Sign in to see your tickets" : "先登入，才看得到你的票") + '</h2><p>' + (sxEN() ? "Use the email you bought with. Tickets bought on another phone or in Instagram show up here too." : "用購買時的 Email 登入。在別的手機或 IG 裡買的票，也會在這裡。") + '</p>' + loginForm() + '</div>' + (sale ? '<button type="button" class="tkb-cta ghost wide tkw-add" data-act="open-buy" data-ev="' + esc(sale.id) + '">' + (sxEN() ? "No ticket yet? Get one" : "還沒買？去購票") + '</button>' : '') + addB;
      if (!noSay && !delivery) h += '<div class="tkw-empty"><div class="ic">' + ic("star", "bi") + '</div><b>還沒有票</b><p>買票後，票會自動放進這裡。<br>入場 QR 也會同時寄到你的信箱。</p>' +
        (sale ? '<button class="tkb-cta wide" data-act="open-buy" data-ev="' + esc(sale.id) + '">去購票 <i>→</i></button>' : '') + '</div>' + addB;
      return h;
    }
    if (!hasPast) S.tab = "up";
    if (hasPast) h += '<div class="tk-seg"><button class="' + (S.tab !== "past" ? "on" : "") + '" data-act="tab" data-tab="up">即將到來</button><button class="' + (S.tab === "past" ? "on" : "") + '" data-act="tab" data-tab="past">過往</button></div>';
    if (!S.session && !unlockCreds()) h += loginCard(S.walletMerch);
    if (S.tab === "past") {
      var pt = pastTickets();
      if (!pt.length) h += '<div class="tk-empty">還沒有過往的票。<br>入場過的票會變成票根留在這裡。</div>';
      h += pt.map(function (t) { var ev = t.event || {}; return '<button class="tk-pastrow" data-act="open-pass" data-id="' + esc(t.id) + '"><div class="pp"></div><div><b>' + esc(ev.name || t.id) + '</b><span>' + md(ev.startAt) + ' · ' + (t.status === "used" ? "已入場 " + hm(t.usedAt) : (t.status === "refunded" ? "已退票" : (t.status === "void" ? "已作廢" : "已結束"))) + '</span></div><span class="chv">›</span></button>'; }).join("");
      return h;
    }
    var ups = mineEv;
    if (!ups.length) h += '<div class="tk-empty">沒有即將到來的票。</div>';
    h += ups.map(evCard).join("");
    return h;
  }

  /* ---------- 入場票 ---------- */
  /* B418T：同一場的每張票都看得到：能用的在前，已入場／已退票／已作廢、已轉讓在後 */
  function seatCmp(a, b) { var x = String(a.seatId || "").split("-"), y = String(b.seatId || "").split("-"); return a.seatId && b.seatId ? (x[0] - y[0]) || (x[1] - y[1]) : 0; }   // 同一場幾張票照座位排，不照出票順序
  function sibsFor(evId) {
    if (AW_ON) { var ids = awIds(evId); return awUniq(awLive(evId).concat(S.tickets.filter(function (t) { return ids.indexOf(t.eventId) >= 0 && !isLive(t); }), ids.reduce(function (a, x) { return a.concat(outFor(x)); }, []))); }
    return ticketsFor(evId).slice().sort(seatCmp).concat(S.tickets.filter(function (t) { return t.eventId === evId && !isLive(t); }), outFor(evId));
  }
  function tStat(t) {
    var en = sxEN();
    if (t._out) return { c: "out", n: en ? "Transferred" : "已轉讓" };
    if (t.status === "used") return { c: "used", n: en ? "Used" : "已入場" };
    if (t.status === "refunded") return { c: "out", n: en ? "Refunded" : "已退票" };
    if (t.status === "void") return { c: "out", n: en ? "Void" : "已作廢" };
    if (t.expired) return { c: "out", n: en ? "Ended" : "已結束" };
    if (t.transferPending) return { c: "pend", n: en ? "Transferring" : "轉讓中" };
    return { c: "ok", n: en ? "Valid" : "有效" };
  }
  function tStripHTML(sibs, cur) {
    var en = sxEN();
    return '<div class="tk-tstrip" role="group" aria-label="' + (en ? "Your tickets" : "這場的每張票") + '">' + sibs.map(function (x, i) {
      var st = tStat(x), on = x.id === cur;
      return '<button type="button" class="tk-tchip ' + st.c + (on ? ' on' : '') + '" data-act="pass-jump" data-id="' + esc(x.id) + '"' + (on ? ' aria-current="true"' : '') + ' aria-label="' + (en ? 'Ticket ' + (i + 1) + ', ' : '第 ' + (i + 1) + ' 張，') + esc(st.n) + '"><b>' + (is14(x.eventId) && x.tierName ? esc(x.tierName) : ("0" + (i + 1)).slice(-2)) + '</b>' + (x.seatId ? '<small>' + esc(seatTag(x)) + '</small>' : '') + '<i>' + esc(st.n) + '</i></button>';
    }).join("") + '</div>';
  }
  function passStep(d) {   // B407T：同一場的下一張／上一張
    var t = ticketById(S.sel); if (!t) return;
    var sibs = awUse() || AW_ON && is14(t.eventId) ? (isShown(t) ? awShow(t.eventId) : []) : sibsFor(t.eventId), i = sibs.map(function (x) { return x.id; }).indexOf(t.id), n = sibs[i + d];   // B410T：已轉讓的排在最後。B430T：只在可入場的票之間切換
    if (!n) return; var restore = document.activeElement && document.activeElement.dataset.act === 'pass-step'; ++n14PassStep; S.sel = n.id; hap(6); renderLayer("pass"); n14PassTop(restore ? d : 0);
  }
  (function () {   // B407T：票券頁左右滑換票（只在同一場有多張時）
    var x0 = null, y0 = null;
    document.addEventListener("touchstart", function (e) { var a = e.target.closest && e.target.closest('.tk-layer[data-layer="pass"] .tk-pass'); if (!a || !e.touches[0]) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    document.addEventListener("touchend", function (e) { if (x0 == null || !e.changedTouches[0]) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) passStep(dx < 0 ? 1 : -1); }, { passive: true });
  })();
  /* B423T（CÉON 11/05）：12/27 生日會入場票改用 V2 黑白膠片票卡。底圖已印好場次資料，所以只給這一場；
     QR、票號、狀態都來自這張票自己的後台資料。?tkv2=0 可在這次開啟時看回舊樣式。 */
  /* B475T（CÉON 11/10）：票面換成生日會海報（下方加一條放座位和編號）。舊的黑白膠片票面留著：要換回去，把下一行改回 "shop-assets/ticket-v2-1227-m3x.png"，並把 V2B 改成 false */
  var V2_ART = "shop-assets/bday-1227/ticket-art-v3.jpg", V2B = true, V2C = true,   /* B556T（CÉON 11/13）：票卡換成新海報，真的 QR 放在海報右下角的拍立得裡；下面一條放座位號 */ BDAY_POSTER = asset("shop-assets/bday-1227/poster-shop-full.webp"), V2_OFF = /[?&]tkv2=0\b/.test(location.search);
  function v2Ev(t) { return Object.assign({}, eventById(t.eventId) || {}, t.event || {}); }
  function v2EvOk(id, ev) {
    if (is14(id)) return true;
    if (V2_OFF || C.demo || !ev || !/^(meet-20261227|meet-test|meet-load-[a-z0-9]+)$/.test(id || "")) return false;   // 示範模式不用真票外觀
    var d = tw(ev.startAt), load = /^meet-load-/.test(id);   // B426T（CÉON 11/05 真機）：壓測票也看新票卡；這種場次只存在測試後台，地點寫「壓測」
    return !!d && d.getUTCFullYear() === 2026 && d.getUTCMonth() === 11 && d.getUTCDate() === 27 && /^14:(00|30)$/.test(hm(ev.startAt)) && (load || /微風影城\s*8\s*樓/.test(ev.venue || ""));
  }
  function v2ok(t, ev) { return !!t && (is14(t.eventId) || (!t.tier || t.tier === "ga") && v2EvOk(t.eventId, ev)); }
  function v2State(t, ev) {
    var en = sxEN();
    if (t._out) return { c: "out", b: en ? "Transferred" : "已轉讓", s: en ? "Not valid for entry" : "不能入場" };
    if (t.status === "used") return { c: "used", b: en ? "Admitted" : "✓ 已入場", s: t.usedAt ? md(t.usedAt) + " " + hm(t.usedAt) : "" };
    if (t.status === "refunded") return { c: "out", b: en ? "Refunded" : "已退票", s: en ? "Not valid for entry" : "不能入場" };
    if (t.status === "void") return { c: "out", b: en ? "Void" : "已作廢", s: en ? "Not valid for entry" : "不能入場" };
    if (t.expired) return { c: "out", b: en ? "Ended" : "已結束", s: "" };
    if (!isLive(t)) return { c: "out", b: en ? "Unavailable" : "不能入場", s: "" };
    if (!qrUnlocked(ev)) return { c: "wait", b: en ? "Not yet" : "尚未開放", s: "" };
    if (!t.qr || is14(t.eventId) && !n14HasCode(t)) return { c: "wait", b: en ? "Preparing" : "準備中…", s: en ? "Entry QR" : "入場 QR" };
    return { c: "ok" };
  }
  function v2Card(t, ev) {
    if (is14(t.eventId)) return c14Card(t, ev);
    var en = sxEN(), st = v2State(t, ev), ok = st.c === "ok", tier = t.tierName || (en ? "Entry ticket" : "入場票");
    if (st.c === "used" && qrOf(t)) ok = "in";
    var box = ok ? '<button type="button" class="tk-v2-qr' + (ok === "in" ? ' qr-in' : '') + '" data-act="v2-zoom" data-id="' + esc(t.id) + '" aria-label="' + (en ? "Enlarge entry QR" : "放大入場 QR") + '"><canvas data-v2="' + esc(t.id) + '" width="480" height="480"></canvas></button>'
      + (ok === "in" ? '<b class="tk-v2-in">' + esc(inTx(t)) + '</b>' : '')
      : '<div class="tk-v2-st ' + st.c + '"><b>' + esc(st.b) + '</b>' + (st.s ? '<span>' + esc(st.s) + '</span>' : '') + '</div>';
    return '<article class="tk-pass tk-v2' + (V2B ? ' tk-v2b' : '') + (V2C ? ' tk-v2c' : '') + ' is-' + (isIn(t) && qrOf(t) ? "in" : st.c) + '"><img class="tk-v2-art" src="' + esc(asset(V2_ART)) + '" alt="CHANCE ' + (en ? "Birthday Party ticket" : "生日會票券") + '">' + box +
      (!V2B && hm(ev.startAt) === "14:30" ? '<div class="tk-v2-time">' + (en ? "Doors 14:00 · Starts 14:30" : "14:00 入場・14:30 開始") + '</div>' : '') +
      (t.seatId ? '<div class="tk-v2-meta has-seat"><b class="tk-v2-seat">' + esc(seatTag(t)) + '</b></div>' : '<div class="tk-v2-meta"><b>' + esc(tier) + '</b></div>') +
      '<div class="tk-v2-side">' + (/^meet-(test$|load-)/.test(t.eventId || "") ? '<em>' + (en ? "TEST TICKET" : "測試票") + '</em>' : '') + '</div></article>';
  }
  function v2Holder() { return '<div class="tk-v2-sub"><span>' + (sxEN() ? "Holder" : "持票人") + '</span><b>' + esc(maskEmail(S.email)) + '</b></div>'; }
  function v2Draw(el) { if (!el) return; el.querySelectorAll("canvas[data-v2]").forEach(function (c) { var t = ticketById(c.getAttribute("data-v2")); if (!t || !qrOf(t)) return; var px = Math.round((c.clientWidth || 0) * (window.devicePixelRatio || 1)); drawQR(c, qrOf(t), px > 0 ? px / 2 : Number(c.getAttribute("data-size")) || 240, isLive(t) ? "" : is14(t.eventId) ? "#735317" : QR_IN); }); }   // 依實際螢幕像素畫，每格都是整數像素，不被縮放糊掉
  window.addEventListener("resize", function () { ["pass", "bought", "done"].forEach(function (n) { var el = layerEl(n); if (el) v2Draw(el); }); });
  var n14PassStep = 0;
  function n14ReadyCode(t) {
    return t && is14(t.eventId) && isLive(t) && !t._out && !t.transferPending && n14HasCode(t) && qrUnlocked(v2Ev(t));
  }
  function n14TicketView() {
    if (!qrIsOpen() && S.layers.indexOf("pass") < 0) return "";
    return JSON.stringify(S.tickets.filter(function (t) { return is14(t.eventId); }).map(function (t) {
      return [t.id, t.tier, t.ver, t.status, t.usedAt, t.expired, t.transferPending, qrOf(t), t.canTransfer];
    }));
  }
  /* A refresh can finish between opening a ticket and enlarging it. Update both
     views in the same task. Keep the same ID, even when a ticket disappears. */
  function n14RefreshOpenCode(previous) {
    if (!previous || previous === n14TicketView()) return;
    var pass = layerEl("pass");
    if (pass && !pass.classList.contains("out") && pass.querySelector(".n14-pass")) renderLayer("pass");
    if (qrIsOpen() && qrEl.__concert) qrPaint();
  }
  function n14PassTop(arrow) {
    var l = layerEl("pass");
    if (!l || !l.querySelector(".n14-pass")) return;
    l.scrollTop = 0;
    if (!arrow || qrIsOpen() || S.layers[S.layers.length - 1] !== "pass") return;
    var target = l.querySelector('.aw-pg button:not(:disabled)[data-d="' + (arrow < 0 ? -1 : 1) + '"]');
    n14Focus(target || l.querySelector(".aw-pg button:not(:disabled)") || l.querySelector(".aw-back"));
  }
  // A receipt is scoped to a single charge. In the ticket wallet, normal
  // wallet ordering (including other purchases) is still used.
  function n14ReceiptPasses(evId) {
    if (!is14(evId) || S.layers[S.layers.length-1] !== "bought" || !S.sum || S.sum.evId !== evId) return null;
    return sumNew(S.sum).filter(function (t) { return v2ok(t, v2Ev(t)); });
  }
  function n14AlignReceipt(t) {
    var batch = t && n14ReceiptPasses(t.eventId);
    if (!batch) return;
    var index = batch.findIndex(function (row) { return row.id === S.v2z; });
    if (index < 0 || index === Number(S.sum.ti || 0)) return;
    S.sum.ti = index;
    renderLayer("bought");
  }
  // Best effort only. Never change display brightness. Opening a QR must
  // still work without permissions, or on devices without Wake Lock.
  var n14Light = null;
  function n14KeepScreen(active) {
    if (!active || document.hidden) {
      var old = n14Light; n14Light = null;
      if (old && old.lock) try { old.lock.release().catch(function () {}); } catch (e) {}
      return;
    }
    if (n14Light || !navigator.wakeLock || !navigator.wakeLock.request) return;
    var owner = n14Light = {};
    function done() { if (n14Light === owner) n14Light = null; }
    try {
      navigator.wakeLock.request("screen").then(function (lock) {
        if (n14Light !== owner || !qrIsOpen() || document.hidden) { done(); lock.release().catch(function(){}); return; }
        owner.lock = lock; lock.addEventListener("release",done,{once:true});
      }).catch(done);
    } catch(e) { done(); }
  }
  function n14ScreenVisible() {
    n14KeepScreen(qrIsOpen() && qrEl.__concert && !!qrEl.querySelector(".n14-white canvas"));
  }
  document.addEventListener("visibilitychange",n14ScreenVisible);
  window.addEventListener("pagehide",function () { n14KeepScreen(false); });
  window.addEventListener("pageshow",n14ScreenVisible);
  function v2List(evId) { return (n14ReceiptPasses(evId) || (AW_ON ? awShow(evId) : sibsFor(evId))).filter(qrOf); }
  function v2ZoomHTML() {
    var en = sxEN(), t = ticketById(S.v2z), h = bar(en ? "My ticket" : "我的票", "ENTRY QR");
    if (!t || !qrOf(t)) return h + '<div class="tk-empty">' + (en ? "This ticket can’t show an entry QR right now." : "這張票現在不能出示入場 QR。") + '</div>';
    var L = v2List(t.eventId), i = L.map(function (x) { return x.id; }).indexOf(t.id);
    var pg = L.length > 1 ? '<div class="tk-pager"><button type="button" data-act="v2-step" data-d="-1" aria-label="' + (en ? "Previous ticket" : "上一張") + '"' + (i <= 0 ? " disabled" : "") + '>‹</button><span>' + (en ? 'Ticket <b>' + (i + 1) + '</b> of ' + L.length : '第 <b>' + (i + 1) + '</b> / ' + L.length + ' 張') + '</span><button type="button" data-act="v2-step" data-d="1" aria-label="' + (en ? "Next ticket" : "下一張") + '"' + (i >= L.length - 1 ? " disabled" : "") + '>›</button></div>' : '';
    return h + pg + '<div class="tk-v2z"><div class="bx"><canvas data-v2="' + esc(t.id) + '" data-size="360" width="720" height="720"></canvas></div><b>' + (t.seatId ? esc(seatTag(t)) : esc(is14(t.eventId) ? r14Tn(t.tier, t.tierName) : t.tierName || (en ? "Entry ticket" : "入場票"))) + '</b><span>' + esc(t.id) + '</span><p>' + (en ? "Turn your screen brightness up and show this to staff." : "把螢幕亮度調高，出示給工作人員掃描。") + '</p></div>';
  }
  function v2Step(d) { var t = ticketById(S.v2z); if (!t) return; var L = v2List(t.eventId), i = L.map(function (x) { return x.id; }).indexOf(t.id), n = L[i + d]; if (!n) return; S.v2z = n.id; S.sel = n.id; hap(6); renderLayer("v2qr"); if (S.layers.indexOf("pass") >= 0) renderLayer("pass"); }
  /* B555T（CÉON 11/13：點 QR 不要再跳另一頁，會閃）：放大的 QR 改成同一頁從下面滑上來的卡片；✕ 或點外面收回，下面的票券頁不動 */
  var qrEl = null;
  function qrIsOpen() { return !!(qrEl && qrEl.classList.contains("open")); }
  /* Never put a second ticket within the scanner's field of view. */
  function n14Unavailable() {
    return '<div class="n14-zoom"><div role="status" class="n14-qh"><b>' +
      o14L("這張票已不在票夾", "Ticket no longer available") + '</b><span>' +
      o14L("請關閉視窗，回到我的票確認。", "Close this view to check My tickets.") + '</span></div></div>';
  }
  function n14Zoom(t, close) {
    var list = v2List(t.eventId), i = list.map(function (x) { return x.id; }).indexOf(t.id);
    var all = n14ReceiptPasses(t.eventId) || (AW_ON ? awShow(t.eventId) : list);
    var number = all.findIndex(function (x) { return x.id === t.id; }) + 1;
    var status = v2State(t, v2Ev(t)), used = isIn(t), ok = i >= 0 && (status.c === "ok" || used) && !!qrOf(t);
    var title = r14Tn(t.tier, t.tierName) || o14L("入場票", "Admission");
    var nav = function (d, label) {
      return '<button type="button" data-qs="step" data-d="' + d + '" aria-label="' + label + '"' + (i + d < 0 || i + d >= list.length ? ' disabled' : '') + '>' + (d < 0 ? '‹' : '›') + '</button>';
    };
    return close + '<div class="n14-zoom">' +
      '<div class="n14-qh" aria-live="polite"><b>' + esc(title) + '</b><span>' +
        (used ? esc(inTx(t)) + o14L(" · 不能再入場", " · No re-entry") : ok && t.transferPending ? o14L("等朋友收票中", "Waiting for your friend to accept.") : ok ? o14L("一人一碼，請調亮螢幕", "Turn up screen brightness") : esc(status.b)) +
      '</span></div>' +
      (ok ? '<div class="n14-white"><canvas data-v2="' + esc(t.id) + '" data-size="360" width="720" height="720" aria-label="' + o14L("票券 QR", "Ticket QR") + '"></canvas></div>' : '') +
      '<div class="n14-qid">' + o14L("票號 ", "No. ") + '<bdi>' + esc(t.id) + '</bdi></div>' +
      (all.length > 1 && number && i >= 0 ? '<div class="n14-steps">' + nav(-1, o14L("上一張", "Previous ticket")) +
        '<span aria-live="polite">' + o14L("第 " + number + " 張，共 " + all.length + " 張", "Ticket " + number + " of " + all.length) + n14InCount(all) + '</span>' +
        nav(1, o14L("下一張", "Next ticket")) + '</div>' : '') + '</div>';
  }
  function qrInner() {
    var en = sxEN(), t = ticketById(S.v2z);
    var x = '<button type="button" class="qx" data-qs="x" aria-label="' + (en ? "Close" : "關閉") + '">✕</button>';
    if (t && is14(t.eventId)) return n14Zoom(t, x);
    if (qrEl && qrEl.__concert) return x + n14Unavailable();
    if (!t || !qrOf(t)) return x + '<div class="tk-empty">' + (en ? "This ticket can’t show an entry QR right now." : "這張票現在不能出示入場 QR。") + '</div>';
    var L = v2List(t.eventId);
    /* B559T（CÉON 11/13：「四張就一次四張」）：同一筆有好幾張時，同一頁由上往下全部列出，每張有自己的 QR、座位、一人一碼的提醒 */
    if (L.length > 1) {
      var one = function (y, k) {
        return '<div class="tk-v2z qa' + (isLive(y) ? '' : ' is-in') + '" data-q="' + esc(y.id) + '"><div class="qh"><b>' + (en ? 'Ticket ' + (k + 1) + ' of ' + L.length : '第 ' + (k + 1) + ' / ' + L.length + ' 張') + '</b><span>' + (y.seatId ? esc(seatTag(y)) : esc(is14(y.eventId) ? r14Tn(y.tier, y.tierName) : y.tierName || (en ? "Entry ticket" : "入場票"))) + '</span></div>' +
          '<div class="bx"><canvas data-v2="' + esc(y.id) + '" data-size="300" width="600" height="600"></canvas></div>' + (isLive(y) ? '' : '<b class="q-in">' + esc(inTx(y)) + '</b>') + '<span>' + esc(y.id) + '</span></div>';
      };
      var qIn = L.filter(isIn).length;
      return x + '<div class="qtop"><b>' + (qIn ? (en ? L.length + ' tickets · ' + qIn + ' admitted' : '共 ' + L.length + ' 張・已入場 ' + qIn + ' 張') : en ? L.length + ' tickets · one QR per person' : '共 ' + L.length + ' 張・一個 QR 只能一個人入場') + '</b><span>' + (en ? 'Scroll down to see them all. Turn your screen brightness up.' : '往下滑看全部，把螢幕亮度調高給工作人員掃。') + '</span></div>' + L.map(function (y, k) { return { y: y, k: k }; }).sort(function (a, b) { return is14(t.eventId) ? (isLive(t) ? (b.y.id === t.id) - (a.y.id === t.id) : 0) || a.k - b.k : a.k - b.k; }).map(function (p) { return one(p.y, p.k); }).join("");   /* B638T：2/14 從哪一張點進來，哪一張排最上面，不會先掃到別張 */
    }
    var pg = '';
    return x + pg + '<div class="tk-v2z' + (isLive(t) ? '' : ' is-in') + '"><div class="bx"><canvas data-v2="' + esc(t.id) + '" data-size="360" width="720" height="720"></canvas></div><b>' + (t.seatId ? esc(seatTag(t)) : esc(is14(t.eventId) ? r14Tn(t.tier, t.tierName) : t.tierName || (en ? "Entry ticket" : "入場票"))) + '</b><span>' + esc(t.id) + '</span><p>' + (!isLive(t) ? esc(inTx(t)) : en ? "One QR admits one person. Turn your screen brightness up and show this to staff." : "一個 QR 只能一個人入場。把螢幕亮度調高，出示給工作人員掃描。") + '</p></div>';
  }
  function qrPaint() {
    if (!qrEl) return;
    var b = qrEl.querySelector(".qb"), t = ticketById(S.v2z), active = document.activeElement;
    var saved = active && b.contains(active) ? [active.getAttribute("data-qs"), active.getAttribute("data-d")] : null;
    b.innerHTML = qrInner();
    qrEl.classList.toggle("c14-q", !!qrEl.__concert);
    qrEl.setAttribute("aria-label", o14L("出示票券", "Show ticket"));
    v2Draw(b);
    n14ScreenVisible();
    if (qrEl.__concert) {
      b.scrollTop = 0;
      var el = saved && Array.prototype.find.call(b.querySelectorAll("button:not(:disabled)"), function (n) { return n.dataset.qs === saved[0] && (n.getAttribute("data-d") || null) === saved[1]; });
      try { (el || b.querySelector(".qx")).focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function qrNext() {   /* B641T */
    if (!qrIsOpen()) return; var t = ticketById(S.v2z), n = t && v2List(t.eventId).filter(is14(t.eventId) ? n14ReadyCode : isLive)[0]; if (!n) return;
    if (is14(t.eventId)) {
      S.v2z = S.sel = n.id; qrPaint();
      if (S.layers.indexOf("pass") >= 0) renderLayer("pass");
      return;
    }
    S.v2z = n.id; var e = qrEl.querySelector('[data-q="' + n.id + '"]'); if (e) e.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function qrOpen(id) { ++n14PassStep;
    S.v2z = id;
    if (!qrEl) {
      qrEl = document.createElement("div"); qrEl.className = "tk-qrs"; qrEl.setAttribute("role", "dialog"); qrEl.setAttribute("aria-modal", "true"); qrEl.innerHTML = '<div class="qb"></div>';
      qrEl.addEventListener("click", function (e) {
        if (e.target === qrEl) return qrClose();
        var b = e.target.closest && e.target.closest("[data-qs]"); if (!b || b.disabled) return;
        var a = b.getAttribute("data-qs");
        if (a === "x") qrClose();
        else if (a === "step") qrStep(Number(b.getAttribute("data-d")) || 0);
      });
      qrEl.addEventListener("keydown", function (e) {
        if (!qrIsOpen() || !qrEl.classList.contains("c14-q")) return;
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); qrClose(); }
        else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); qrStep(e.key === "ArrowLeft" ? -1 : 1); }
        else if (e.key === "Tab") {
          var a = qrEl.querySelectorAll("button:not(:disabled)"), last = a.length - 1;
          if (last >= 0 && e.target === a[e.shiftKey ? 0 : last]) { e.preventDefault(); a[e.shiftKey ? last : 0].focus(); }
        }
      });
      document.body.appendChild(qrEl);
    }
    qrEl.__concert = is14((ticketById(id) || {}).eventId); qrEl.__turn = (qrEl.__turn || 0) + 1; qrEl.__from = document.activeElement; qrEl.__start = S.sel;
    clearTimeout(qrEl._t); qrEl.classList.add("open"); qrPaint(); hap(6);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (qrEl.classList.contains("open")) qrEl.classList.add("in"); }); });
    /* B563T：卡片自己佔一筆瀏覽紀錄（層數照舊記現在這一層）→ 手機的「上一頁」只收卡片，下面的票券頁不會跟著關 */
    if (!qrEl._hist) { qrEl._hist = true; hPush({ qr: 1 }); }
    entryWatch();
  }
  function qrClose(now, pop) {   // pop＝瀏覽器「上一頁」叫的（那一筆紀錄已經退掉了）
    if (!qrIsOpen()) return;
    var hist = qrEl._hist; qrEl._hist = false;
    if (pop && !hist) return;   /* B563T：自己按 ✕ 已經在收了（那筆紀錄是我們自己退的）→ 不打斷收起來的動畫 */
    n14KeepScreen(false);
    qrEl.classList.remove("in"); clearTimeout(qrEl._t); qrEl.__turn = (qrEl.__turn || 0) + 1;
    var done = function () {
      qrEl.classList.remove("open"); qrEl.querySelector(".qb").innerHTML = "";
      if (qrEl.__concert) n14AlignReceipt(ticketById(S.v2z));
      var l = layerEl(S.layers[S.layers.length - 1]);
      var moved = qrEl.__concert && qrEl.__start !== S.sel && l && l.dataset.layer === "pass";
      if (moved) n14PassTop();
      var trg = !moved && qrEl.__from && qrEl.__from.isConnected ? qrEl.__from : l && l.querySelector(".n14-pass .c14-qr");
      if (trg && qrEl.classList.contains("c14-q")) try { trg.focus({ preventScroll: true }); } catch (e) {}
      qrEl.__from = null;
    };
    if (now) done(); else qrEl._t = setTimeout(done, 340);
    if (hist && !pop) { S.selfBack = Date.now(); try { history.back(); } catch (e) {} }   /* B563T：按 ✕／點外面收的 → 把開卡片時加的那一筆退掉（不設 navBack，上一頁的處理就不會多關一頁） */
  }
  function qrStep(d) { var t = ticketById(S.v2z); if (!t) return; var L = v2List(t.eventId), i = L.map(function (x) { return x.id; }).indexOf(t.id), n = L[i + d]; if (!n) return; if (qrEl && qrEl.__concert) { if (i < 0) return; qrEl.__turn++; } S.v2z = n.id; S.sel = n.id; hap(6); qrPaint(); if (S.layers.indexOf("pass") >= 0) renderLayer("pass"); }
  function sumV2(d) {   // 購買成功頁：只放這筆新買到的票，不拿同場舊票充數
    var L = sumNew(d).filter(function (t) { return v2ok(t, v2Ev(t)); }); if (!L.length) return "";
    var en = sxEN(), i = Math.max(0, Math.min(Number(d.ti) || 0, L.length - 1)), t = L[i];
    var pg = L.length > 1 ? '<div class="tk-pager"><button type="button" data-act="sum-step" data-d="-1" aria-label="' + (en ? "Previous ticket" : "上一張") + '"' + (i <= 0 ? " disabled" : "") + '>‹</button><span>' + (en ? 'Ticket <b>' + (i + 1) + '</b> of ' + L.length : '第 <b>' + (i + 1) + '</b> / ' + L.length + ' 張') + (t.seatId ? '・' + esc(seatTag(t)) : '') + '</span><button type="button" data-act="sum-step" data-d="1" aria-label="' + (en ? "Next ticket" : "下一張") + '"' + (i >= L.length - 1 ? " disabled" : "") + '>›</button></div>' : '';
    return '<div class="tk-sum-v2">' + pg + v2Card(t, v2Ev(t)) + '</div>';
  }
  function passHTML() { var h = passInner(); return awUse() || AW_ON && is14((ticketById(S.sel) || {}).eventId) ? '<div class="aw aw-pass">' + h + '</div>' : h; }
  function passInner() {
    var t = ticketById(S.sel), awp = awUse() || !!(AW_ON && t && is14(t.eventId));
    var h = awp ? awBack() : bar("我的票", "ENTRY PASS", { act: "share-ev", label: "分享", icon: "⇪" });
    if (!t) return h + (mineNote() || '<div class="tk-empty">這張票已經不在「我的票」裡（可能已轉讓給朋友）。</div>') + '<div class="tk-list"><button data-act="back">返回<span>›</span></button></div>';   // B414T   /* B563T：登入過期或連不上時，寫清楚原因，不說成「已轉讓」 */
    var ev = Object.assign({}, eventById(t.eventId) || {}, t.event || {}), k = evKind(ev), live = isLive(t), open = live && qrUnlocked(ev), slim = open || isIn(t) && !!qrOf(t);   /* B641T：掃過後版面不要跳，只換顏色 */
    var st = t.status === "used" ? '<span class="tk-st warn">已入場</span>' : (t.status === "refunded" ? '<span class="tk-st bad">已退票</span>' : (t.status === "void" ? '<span class="tk-st bad">已作廢</span>' : (t.expired ? '<span class="tk-st bad">已結束</span>' : '<span class="tk-st">VALID</span>')));
    var mid;
    if (open && t.qr) mid = '<div class="tk-qrwrap2"><canvas id="tkqr-' + cssId(t.id) + '" width="480" height="480"></canvas><div class="tk-qrid">' + esc(t.id) + '</div></div>';
    else if (live && open && !t.qr) mid = '<div class="tk-lock"><div class="ic">⏳</div><b>入場 QR 準備中…</b><p>通常幾秒內就會出現。</p></div>';   // B360T：票有了但 QR 還沒好，不要說成「開場前才出現」
    else if (live) mid = '<div class="tk-lock"><div class="ic">🔒</div><b>入場 QR 還沒出現</b><p>為了防止截圖轉賣，開場前 ' + QR_LOCK_H + ' 小時<br>（' + md(ev.startAt) + ' ' + hm(new Date(openMs(ev)).toISOString()) + '）會自動出現在這裡</p>' + cdHTML(openMs(ev), "tk-lcd") + '</div>';
    else if (qrOf(t)) mid = '<div class="tk-qrwrap2 qr-in"><canvas id="tkqr-' + cssId(t.id) + '" width="480" height="480"></canvas><b class="q-in">' + esc(inTx(t)) + '</b><div class="tk-qrid">' + esc(t.id) + '</div></div>';
    else if (t.status === "used") mid = '<div class="tk-stubbox"><b>✓ 已入場</b><span>' + md(t.usedAt) + ' ' + hm(t.usedAt) + ' · ' + esc(t.id) + '</span></div>' + (isEventDay(ev) ? '<button class="tk-btn p" style="margin:0 16px 16px;width:calc(100% - 32px)" data-act="photo-qr">📸 拍照用 QR（給攝影師拍）</button>' : '');
    else mid = '<div class="tk-stubbox"><b>—</b><span>' + esc(t.id) + '</span></div>';
    /* B407T（CÉON 11/03 真機）：一次買多張後，票券頁只看得到第一張 → 同一場有多張時，上方顯示「第 1 / 5 張」和 ‹ ›，也可以左右滑 */
    var sibs = sibsFor(t.eventId), si = sibs.map(function (x) { return x.id; }).indexOf(t.id);
    if (!awp && sibs.length > 1 && si >= 0) h += '<div class="tk-pager' + (/^(out|used)$/.test(tStat(t).c) ? " is-out" : "") + '"><button type="button" data-act="pass-step" data-d="-1" aria-label="上一張"' + (si <= 0 ? " disabled" : "") + '>‹</button><span>' + (sxEN() ? 'Ticket <b>' + (si + 1) + '</b> of ' + sibs.length : '第 <b>' + (si + 1) + '</b> / ' + sibs.length + ' 張') + (t.seatId ? '・' + esc(seatTag(t)) : '') + (tStat(t).c === "ok" ? '' : '<em' + (tStat(t).c === "pend" ? ' class="p"' : '') + '>' + esc(tStat(t).n) + '</em>') + '</span><button type="button" data-act="pass-step" data-d="1" aria-label="下一張"' + (si >= sibs.length - 1 ? " disabled" : "") + '>›</button></div>' + tStripHTML(sibs, t.id);
    if (t._out) {   // B410T：已轉讓的票：灰色、沒有 QR
      var oev = Object.assign({}, eventById(t.eventId) || {}, t.event || {}), when = t.at ? md(t.at) + ' ' + hm(t.at) : "";
      if (v2ok(t, oev)) return h + v2Card(t, oev) + '<div class="tk-v2-sub"><span>' + (sxEN() ? "Transferred to" : "轉給") + '</span><b>' + esc(t.to || (sxEN() ? "a friend" : "朋友")) + (when ? '・' + esc(when) : '') + '</b></div>' + (awp ? awOthers(t) : '<div class="tk-list"><button data-act="back">返回<span>›</span></button></div>');
      h += '<article class="tk-pass dead tk-outpass"><div class="tk-art"><i>' + esc(evKind(oev).lab) + (oev.code ? ' · ' + esc(oev.code) : '') + '</i><b>CHANCE</b></div><div class="tk-body">' +
        '<div class="tk-title"><b>' + esc(oev.name || "CHANCE") + '</b><span class="tk-st bad">已轉讓</span></div>' +
        (t.tierName ? '<div class="tk-tierbadge"><span class="bd">' + esc(t.tierName) + '</span>' + (t.seatId ? '<span class="sn">座位 ' + esc(seatTag(t)) + '</span>' : '') + '</div>' : '') +
        '<div class="tk-tear"></div><div class="tk-stubbox"><b>這張票已轉讓，不能入場</b><span>轉給 ' + esc(t.to || "朋友") + (when ? '・' + esc(when) : '') + '</span><span>' + esc(t.id) + '</span></div></div></article>';
      return h + (awp ? awOthers(t) : '<div class="tk-list"><button data-act="back">返回<span>›</span></button></div>');
    }
    if (v2ok(t, ev)) h += (awp && is14(t.eventId) ? awPager(t) : "") + v2Card(t, ev) + (awp && !is14(t.eventId) ? awPager(t) : "") + (is14(t.eventId) ? r14AgreeHTML(t) : "") + v2Holder();
    else h += '<article class="tk-pass ' + (t.status === "used" ? (qrOf(t) ? "" : "used") : (!live ? "dead" : "")) + '"><div class="tk-art" style="' + (slim ? 'height:70px' : '') + '"><i>' + k.lab + (ev.code ? ' · ' + esc(ev.code) : '') + '</i><b' + (slim ? ' style="font-size:24px"' : '') + '>CHANCE</b></div><div class="tk-body">' +
      '<div class="tk-title"><b>' + esc(ev.name || "CHANCE") + '</b>' + st + '</div>' +
      (t.tierName ? '<div class="tk-tierbadge"><span class="bd">' + esc(t.tierName) + '</span>' + (t.seatId ? '<span class="sn">座位 ' + esc(seatTag(t)) + '</span>' : '') + '</div>' : '') +
      '<div class="tk-info">' + (slim ? '' : '<div><div class="tk-lab">Date</div><div class="tk-val">' + md(ev.startAt) + '（' + wk(ev.startAt).slice(-1) + '）' + hm(ev.startAt) + '</div></div><div><div class="tk-lab">Venue</div><div class="tk-val">' + esc(ev.venue || "—") + '</div></div>') +
      '<div><div class="tk-lab">Holder</div><div class="tk-val tk-mail" style="font-size:13px">' + esc(maskEmail(S.email)).replace("@", "@<wbr>") + '</div></div><div><div class="tk-lab">' + (t.tierName ? "票種" : "Ticket") + '</div><div class="tk-val">' + esc(t.tierName || "自由入座") + '</div></div></div>' +
      '<div class="tk-tear"></div>' + mid + '</div></article>';
    if (awp && !v2ok(t, ev)) h += awPager(t);
    var pk = is14(t.eventId) ? c14Perks(t.tier || "ga") : t.perks;   /* B638T：後台那份少了 1V1、擊掌、大合照 */
    if (pk && pk.length) h += '<div class="tk-perkbox"><div class="pt">你的票種享有</div><ul>' + pk.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
    var qL = v2List(t.eventId);   /* B563T：正在看的這張已入場（或不能用）但同一場還有能入場的票 → 按鈕照樣在，一起來的人可以接著出示 */
    if (qL.length > 1) h += '<button type="button" class="tk-allqr" data-act="v2-zoom" data-id="' + esc(is14(t.eventId) ? (n14ReadyCode(t) ? t : qL.find(n14ReadyCode) || qL.find(isIn) || qL[0]).id : live ? t.id : (qL.filter(isLive)[0] || t).id) + '">' + (is14(t.eventId) ? o14L("逐張出示 QR", "Show tickets one by one") : sxEN() ? 'Show all ' + qL.length + ' QR codes' : '出示全部 ' + qL.length + ' 張 QR') + '</button><p class="tk-oneqr">' + (sxEN() ? 'One QR admits one person.' : '一個 QR 只能一個人入場。') + '</p>';   // B559T；B641T：入場過的也列在裡面
    if (t.transferPending) h += '<div class="tk-banner"><span>這張票正在轉讓中（10 分鐘內有效）</span><button class="tk-chip d" data-act="show-transfer">看轉讓 QR</button></div>';
    if (live) {
      /* B554T（CÉON 11/13）：票券頁下面只留三個——導航、入場須知、轉讓給朋友（轉讓中時是「取消轉讓」）；行事曆、拍照 QR、更新票券、生日牆合照、再買一張、分享活動都拿掉 */
      h += '<div class="tk-list">' +
        '<button data-act="map">' + (sxEN() ? 'Directions to the venue' : (/^[A-Za-z0-9]/.test(ev.venue || "") ? '導航到 ' : '導航到') + esc((ev.venue || "會場").replace(/\s*(\d+\s*樓\s*)?[A-Z]\s*廳$/, ""))) + '<span>›</span></button>' +
        '<button data-act="rules">入場須知<span>›</span></button>' +
        (t.transferPending ? '<button class="dim" data-act="cancel-transfer">取消轉讓<span>›</span></button>' : is14(t.eventId) && t.canTransfer === false ? '<p class="c14-shut">' + o14L("轉讓已在 2/14 14:45 截止", "Transfers closed at 14:45 on Feb 14") + '</p>' : '<button class="dim" data-act="transfer">轉讓給朋友<span>›</span></button>') + '</div>';
    } else if (t.status === "used" && !is14(t.eventId)) {   /* 拍照 QR、照片下載是生日會的 */
      var pr = ppRow(ev, t);
      h += '<div class="tk-list">' + (pr || '') + '<button data-act="photo-qr">拍照用 QR<span>›</span></button></div>' +
        '<div class="tk-photos"><b>📸 你的照片</b><span>' + (ppOwned(t.eventId) || ppIncluded(t.eventId) ? "活動後你的合照成片、全場大合照與精選活動照會出現在這裡，免費下載。" : "活動後全場大合照與精選活動照會出現在這裡，免費下載。") + '</span></div>';
    }
    return awp ? h + awOthers(t) : h;
  }
  function ppRow(ev, t) {
    if (!(ev.photoPrice > 0) || ev.photoOnSale === false) return "";
    if (ppOwned(t.eventId) || ppIncluded(t.eventId)) return '<button data-act="noop"><span style="color:#8fd39a;font-size:13px">✓ ' + (ppOwned(t.eventId) ? '已加購' : '票券已含') + '</span>📸 生日牆合照</button>';
    return '<button data-act="buy-pp" data-ev="' + esc(t.eventId) + '">📸 生日牆合照 <small style="color:rgba(255,255,255,.5)">生日牆合照 NT$' + esc(ev.photoPrice) + '</small><span>加購 ›</span></button>';
  }

  /* ---------- 周邊收藏櫃 ---------- */
  function merchHTML() {
    var cab = cabinet(), n = cab.all.length, o = cab.owned.length;
    var h = bar("SHOP", "MERCH");
    h += '<div class="tk-hd"><div class="tk-eyebrow">Owned by You</div><div class="tk-h1 tk-serif">周邊收藏</div></div>';
    h += '<div class="tk-prog"><div class="tt"><span>收藏進度</span><span><b>' + o + '</b> / ' + n + '</span></div><div class="tk-pbar"><i style="width:' + (n ? Math.round(o / n * 100) : 0) + '%"></i></div></div>';
    var list = cab.all.slice().sort(function (a, b) { return (b.owned ? 1 : 0) - (a.owned ? 1 : 0); });
    h += '<div class="tk-grid" style="margin-top:14px">' + list.map(function (i) {
      return '<div class="tk-item' + (i.owned ? '' : ' lk') + '"><button style="all:unset;display:block;cursor:pointer;width:100%" data-act="open-detail" data-key="' + esc(i.key) + '"><div class="im"><div class="ph">THE SKY</div>' + (i.img ? '<img src="' + esc(i.img) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<span class="tk-tag">' + esc(i.owned ? i.label : dropLabel(i)) + '</span></div><div class="nm">' + esc(i.name) + '</div>' + (i.owned ? '<div class="ds">' + esc(i.desc) + ' · 已收藏</div>' : '') + '</button>' + itemBtn(i) + '</div>';
    }).join("") + '</div>';
    if (!n) h += '<div class="tk-empty">還沒有收藏品。</div>';
    return h;
  }
  function detailHTML() {
    var i = merchItems().filter(function (x) { return x.key === S.detail; })[0];
    if (!i) return bar("周邊", "COLLECTIBLE") + '<div class="tk-empty">找不到這件收藏</div>';
    var h = bar("周邊", "COLLECTIBLE", { act: "share", label: "分享", icon: "⇪" });
    h += '<div class="tk-hero"><div class="ph">THE SKY</div>' + (i.img ? '<img src="' + esc(i.img) + '" alt="" onerror="this.remove()"' + (i.owned ? '' : ' style="filter:saturate(.6) brightness(.8)"') + '>' : '') + '</div>';
    h += '<div class="tk-dl"><span class="tk-tag" style="position:static;display:inline-block">' + esc(i.label) + '</span><div class="v big">' + esc(i.name) + '</div>' + (i.desc ? '<div class="tk-sub" style="margin-top:6px;line-height:1.6">' + esc(i.desc) + '</div>' : '');
    if (i.owned) {
      h += '<div class="k">收藏編號</div><div class="v">' + esc(i.serial ? "No." + ("0" + i.serial).slice(-2) : (i.order || "—")) + '</div>' +
        '<div class="k">收藏狀態</div><div class="v">已收藏' + (i.since ? " · " + md(new Date(i.since).toISOString()) : "") + '</div>';
      if (i.benefits.length) h += '<div class="k">包含的數位特典</div><ul class="tk-ben">' + i.benefits.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join("") + '</ul>';
      h += '</div>' + (i.go ? '<button class="tk-btn p" data-act="goto" data-go="' + esc(i.go) + '">查看數位特典</button>' : '') + '<button class="tk-btn g" data-act="order" data-key="' + esc(i.key) + '">配送與訂單資訊</button>';
    } else {
      if (i.type === "digital") return h + '<div class="k">狀態</div><div class="v">尚未解鎖</div></div><button class="tk-btn p" data-act="goto" data-go="purchase">去解鎖</button>';
      h += '<div class="k">狀態</div><div class="v">' + (i.sold ? "已售完" : (i.soon ? (i.dropAt ? dropLabel(i) + " 開賣" : "即將上架") : "販售中")) + '</div>' + (i.price ? '<div class="k">價格</div><div class="v">NT$' + esc(i.price) + '</div>' : '') + (i.limited ? '<div class="k">限量</div><div class="v">全球 ' + i.limited + ' 件</div>' : '') + '</div>';
      h += i.sold ? '<button class="tk-btn" disabled>SOLD OUT</button>' : (!i.soon && i.price ? '<button class="tk-btn p" data-act="mbuy" data-key="' + esc(i.key) + '">NT$' + esc(i.price) + ' 購買</button>' : (reminded("merch-" + i.key) ? '<button class="tk-btn" disabled>✓ 已設定提醒</button>' : '<button class="tk-btn p" data-act="mremind" data-key="' + esc(i.key) + '">開賣時通知我</button>'));
    }
    return h;
  }

  /* ---------- 選單／說明／小動作 ---------- */
  /* B476T（CÉON 11/10）：SHOP 右上角帳號入口改成文字＋細底線。沒登入寫「登入／查票」，點了直接到我的票的登入畫面；
     登入了寫「我的帳戶」，點了開帳號小視窗（多一顆「我的票」）。只有專輯兌換資料的人，點下去先自動換成票務登入 */
  function acctIn() { return !!(S.session || lsGet(K.sess) || unlockCreds()); }
  function acctLbl(en) { return acctIn() ? (en ? "My account" : "我的帳戶") : (en ? "Sign in / Tickets" : "登入／查票"); }
  function acctBtnHTML(cls, en) { return '<button type="button" class="' + cls + ' tk-acct" data-act="profile">' + esc(acctLbl(en)) + '</button>'; }
  function acctOpen() { ensureSession().then(function (ok) { if (ok) { if (!S.email) S.email = lsGet(K.email) || ""; return profileSheet(); } openLayer("wallet"); setTimeout(function () { var d = $("#tk-login"); if (d && !d.open) { d.open = true; try { d.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} } }, 450); }); }   // 沒登入：直接打開「用 email 找回你的票」，不用再點一次
  function profileSheet() {
    sheet('<h3>' + (S.email ? esc(maskEmail(S.email)) : "尚未登入票務") + '</h3><div class="tk-hint" style="font-size:17px!important;line-height:1.6">票綁在這個 email 上。在別的裝置用同一個 email 登入，也看得到你的票。</div>' +
      '<div class="tk-menu" style="margin-top:14px">' + (S.email ? '<button data-sact="openwallet">我的票</button><button data-sact="showmail">顯示完整 email</button><button class="danger" data-sact="logout">登出票務</button>' : '<button data-sact="openwallet">登入看票</button>') + '<button data-sact="close">關閉</button></div>');
  }
  /* ========== B210T 工作人員：PhotoPass 拍照掃碼紀錄 ==========
   * 掃粉絲票根的「拍照用 QR」→ 記下時間 → 活動後照片依拍攝時間自動配對。沒網路也能掃（存手機，恢復連線自動上傳）。 */
  var PPS = { q: null, busy: false, off: 0, last: {}, timer: 0, cam: false, msg: null };
  var PPS_TIER = { vvip: "VVIP", vip: "VIP", ga: "一般" };
  var PPS_ERR = { bad_format: "不是拍照 QR", not_found: "查無此票", "void": "票已作廢", refunded: "票已退票" };
  function ppsKey() { return lsGet("tk:staffKey") || ""; }
  function ppsOn() { return !!ppsKey() || /[?&]staff=1/.test(location.search); }
  function ppsDev() { var d = lsGet("tk:dev"); if (!d) { d = "d" + Math.random().toString(36).slice(2, 10); lsSet("tk:dev", d); } return d; }
  function ppsQ() { if (!PPS.q) { try { PPS.q = JSON.parse(lsGet("tk:ppq") || "[]") || []; } catch (e) { PPS.q = []; } } return PPS.q; }
  function ppsSave() { lsSet("tk:ppq", JSON.stringify(ppsQ().slice(-600))); }
  function ppsNow() { return Date.now() + PPS.off; }
  function ppsHM(ts) { var d = new Date(ts + 8 * 3600e3); return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2) + ":" + ("0" + d.getUTCSeconds()).slice(-2); }
  function ppsPost(path, body) { return fetch(C.api + path, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body) }); }
  function ppsSyncClock() { var t0 = Date.now(); return fetch(C.api + "/now", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { var t1 = Date.now(); if (j && j.ts) { PPS.off = Math.round(j.ts - (t0 + t1) / 2); var st = $("#pps-stat"); if (st) st.innerHTML = ppsStatHTML(); } }).catch(function () {}); }
  function openStaff() { closeSheet(); if (!ppsKey()) return ppsKeySheet(); ppsSyncClock(); openLayer("ppstaff"); }
  function ppsKeySheet() {
    sheet('<div class="tk-eyebrow">Staff</div><h3>工作人員登入</h3><div class="tk-hint">輸入工作人員金鑰。只存在這支手機，不會給粉絲看到。</div><input class="tk-in" id="tk-ppkey" type="password" autocomplete="off" placeholder="工作人員金鑰"><div class="tk-msg" id="tk-ppkmsg"></div><button class="tk-btn p" data-sact="ppkey-save">登入</button><button class="tk-btn g" data-sact="close">取消</button>');
  }
  function ppsKeySave() {
    var v = (($("#tk-ppkey") || {}).value || "").trim(); if (!v) return msg("#tk-ppkmsg", "請輸入金鑰");
    msg("#tk-ppkmsg", "確認中…", true);
    ppsPost("/ticket/pp/scans", { staffKey: v, eventId: "_check" }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.s === 200 && x.j && x.j.ok) { lsSet("tk:staffKey", v); closeSheet(); ppsSyncClock(); openLayer("ppstaff"); return; }
        if (x.s === 403) return msg("#tk-ppkmsg", "金鑰不對");
        msg("#tk-ppkmsg", "後端還沒更新（需要部署 Worker B210W）");
      }).catch(function () { msg("#tk-ppkmsg", "連不上伺服器，稍後再試"); });
  }
  function staffHTML() {
    var h = bar("票夾", "PHOTO STAFF", { act: "pps-clock", label: "對時", icon: "⏱" });
    h += '<div class="pps">';
    h += '<div class="pps-cam"><video id="pps-cam" playsinline muted autoplay></video><div class="fr"></div><div class="pps-camtxt" id="pps-camtxt">正在開啟相機…</div></div>';
    h += '<div class="pps-res" id="pps-res" aria-live="polite">' + ppsResHTML() + '</div>';
    h += '<div class="pps-btns"><button class="tk-btn g" data-act="pps-undo">撤銷上一位</button><button class="tk-btn g" data-act="pps-manual">手動輸入票號</button></div>';
    h += '<div class="pps-stat" id="pps-stat">' + ppsStatHTML() + '</div>';
    h += '<div class="pps-list" id="pps-list">' + ppsListHTML() + '</div>';
    h += '<p class="pps-help">流程：粉絲打開票根的「拍照用 QR」→ 掃到震動＋綠色 → 攝影師開拍。沒網路也能掃，恢復連線會自動上傳。<br>活動開始前、結束後各按一次右上 ⏱，請攝影師用相機拍下對時畫面。</p>';
    h += '<button class="tk-btn g" data-act="pps-logout">登出工作人員</button></div>';
    return h;
  }
  function ppsResHTML() { var m = PPS.msg; if (!m) return '<div class="idle">等待掃描…</div>'; return '<div class="card ' + (m.ok ? "ok" : "bad") + '"><b>' + esc(m.title) + '</b><span>' + esc(m.sub || "") + '</span></div>'; }
  function ppsStatHTML() {
    var q = ppsQ().filter(function (x) { return !x.undone && !x.err; }), pend = q.filter(function (x) { return !x.sync; }).length;
    return '已掃 <b>' + q.length + '</b> 位 · ' + (pend ? '<em>待上傳 ' + pend + '</em>' : '全部已上傳 ✓') + ' · ' + (navigator.onLine === false ? '<em>離線中</em>' : '連線中') + ' · 手機時間誤差 ' + (PPS.off / 1000).toFixed(1) + ' 秒';
  }
  function ppsLabel(x) { return x.seat ? "No." + x.seat : x.id; }
  function ppsListHTML() {
    var a = ppsQ().slice(-15).reverse();
    if (!a.length) return '<div class="empty">還沒有紀錄</div>';
    return a.map(function (x) { return '<div class="r' + (x.undone ? " un" : "") + (x.err ? " er" : "") + '"><i>' + esc(ppsHM(x.at)) + '</i><b>' + esc(ppsLabel(x)) + '</b><span>' + esc(x.err || PPS_TIER[x.tier] || "") + '</span><em>' + (x.undone ? "撤銷" : x.err ? "✕" : x.sync ? "✓" : "⏳") + '</em></div>'; }).join("");
  }
  function ppsPaint() { var a = $("#pps-res"), b = $("#pps-stat"), c = $("#pps-list"); if (a) a.innerHTML = ppsResHTML(); if (b) b.innerHTML = ppsStatHTML(); if (c) c.innerHTML = ppsListHTML(); }
  function ppsOnScan(text) {
    var m = /^CP1\.([A-Z0-9-]+)$/i.exec(String(text || "").trim());
    if (!m) { hap([60, 60, 60]); PPS.msg = { ok: false, title: "不是拍照 QR", sub: "請粉絲打開票根 →「拍照用 QR」" }; return ppsPaint(); }
    var id = m[1].toUpperCase(), now = ppsNow();
    if (PPS.last[id] && now - PPS.last[id] < 8000) return;
    PPS.last[id] = now; ppsAdd(id, now);
  }
  function ppsAdd(id, at) {
    var e = { cid: "c" + at.toString(36) + Math.random().toString(36).slice(2, 6), qr: "CP1." + id, id: id, at: at, dev: ppsDev(), sync: false };
    ppsQ().push(e); ppsSave(); hap(40);
    PPS.msg = { ok: true, cid: e.cid, title: "✓ 已記錄 " + ppsHM(at), sub: "票號 " + id + "，請攝影師開拍" };
    ppsPaint(); ppsSync();
  }
  function ppsManual() {
    var v = window.prompt("輸入粉絲票根上的票號（例如 1227-ABCD1234）"); if (!v) return;
    v = v.toUpperCase().replace(/\s+/g, "").replace(/^CP1\./, "");
    if (!/^[A-Z0-9-]{6,}$/.test(v)) return toast("票號格式不對");
    ppsAdd(v, ppsNow());
  }
  function ppsUndoSend(e) {
    return ppsPost("/ticket/pp/undo", { staffKey: ppsKey(), eventId: e.ev, at: e.at, cid: e.cid })
      .then(function (r) { if (r.ok) { e.undoPend = false; ppsSave(); } }).catch(function () {});
  }
  function ppsUndo() {
    var q = ppsQ(), e = null; for (var i = q.length - 1; i >= 0; i--) if (!q[i].undone && !q[i].err) { e = q[i]; break; }
    if (!e) return toast("沒有可撤銷的紀錄");
    if (!window.confirm("撤銷 " + ppsLabel(e) + "（" + ppsHM(e.at) + "）這一筆？")) return;
    e.undone = true; if (e.sync && e.ev) e.undoPend = true; ppsSave();
    PPS.msg = { ok: false, title: "已撤銷 " + ppsLabel(e), sub: "這筆不會拿去配對照片" }; ppsPaint();
    if (e.undoPend) ppsUndoSend(e);
  }
  function ppsSync() {
    ppsQ().filter(function (x) { return x.undoPend && x.ev; }).forEach(ppsUndoSend);
    if (PPS.busy || !ppsKey()) return;
    var pend = ppsQ().filter(function (x) { return !x.sync && !x.err && !x.undone; }); if (!pend.length) return;
    PPS.busy = true;
    ppsPost("/ticket/pp/scan", { staffKey: ppsKey(), items: pend.slice(0, 50).map(function (x) { return { cid: x.cid, qr: x.qr, at: x.at, dev: x.dev }; }) })
      .then(function (r) { if (r.status === 403) throw "key"; return r.json(); })
      .then(function (j) {
        (j.results || []).forEach(function (r) {
          var e = ppsQ().filter(function (x) { return x.cid === r.cid; })[0]; if (!e) return;
          e.sync = true;
          if (r.ok) { e.seat = r.seat; e.tier = r.tier; e.ev = r.eventId; if (e.undone) { e.undoPend = true; ppsUndoSend(e); } }
          else e.err = PPS_ERR[r.reason] || "無法記錄";
          if (PPS.msg && PPS.msg.cid === e.cid) PPS.msg = r.ok ? { ok: true, cid: e.cid, title: "✓ " + ppsLabel(e) + (PPS_TIER[e.tier] ? " · " + PPS_TIER[e.tier] : ""), sub: (r.owner || "") + " · " + ppsHM(e.at) + "，請攝影師開拍" } : { ok: false, cid: e.cid, title: e.err, sub: "票號 " + e.id + "，請粉絲確認票券" };
          if (!r.ok) hap([60, 60, 60]);
        });
        ppsSave();
      })
      .catch(function (x) { if (x === "key") PPS.msg = { ok: false, title: "工作人員金鑰失效", sub: "請按最下方登出後重新登入" }; })
      .then(function () { PPS.busy = false; ppsPaint(); });
  }
  function ppsCamStart() {
    var txt = $("#pps-camtxt"), v = $("#pps-cam"); if (!v) return;
    if (!PPS.timer) PPS.timer = setInterval(function () { ppsSync(); var st = $("#pps-stat"); if (st) st.innerHTML = ppsStatHTML(); }, 4000);
    var go = function () {
      PPS.cam = true;
      window.TKScan.start(v, function (t) { if (PPS.cam) ppsOnScan(t); })
        .then(function () { if (txt) txt.innerHTML = ""; })
        .catch(function (e) { PPS.cam = false; if (txt) txt.innerHTML = ((e && (e.name === "NotAllowedError" || e.name === "SecurityError")) ? "相機權限被拒，請到設定開啟" : "相機沒開起來") + ' <button data-act="pps-cam">再試一次</button>'; });
    };
    if (window.TKScan) return go();
    if (txt) txt.textContent = "載入相機…";
    loadScan().then(go).catch(function () { if (txt) txt.innerHTML = '相機元件載入失敗 <button data-act="pps-cam">再試一次</button>'; });
  }
  function ppsStop() { PPS.cam = false; try { window.TKScan && window.TKScan.stop(); } catch (e) {} clearInterval(PPS.timer); PPS.timer = 0; }
  function ppsClock() {
    sheet('<div class="tk-eyebrow">Sync</div><h3>對時畫面</h3><div class="tk-hint">請攝影師用<b>相機</b>拍下這個畫面（活動開始前、結束後各一次），照片才能精準對到粉絲。</div><div class="pps-clock" id="pps-clock">--:--:--</div><div class="pps-clock2" id="pps-clock2"></div><button class="tk-btn p" data-sact="close">完成</button>');
    var tick = function () { var el = $("#pps-clock"); if (!el) return; var n = ppsNow(); el.textContent = ppsHM(n) + "." + Math.floor((n % 1000) / 100); var e2 = $("#pps-clock2"); if (e2) e2.textContent = new Date(n + 8 * 3600e3).toISOString().slice(0, 10) + " 台北時間"; setTimeout(tick, 50); };
    tick();
  }
  window.addEventListener("online", function () { if (PPS.timer) ppsSync(); });
  function walletMenu() {
    sheet('<div class="tk-eyebrow">My tickets</div><h3>我的票</h3><div class="tk-menu" style="margin-top:8px"><button data-sact="add-open">＋ 加入票券（朋友轉給你的票）</button><button data-sact="refresh">更新票券</button><button data-sact="rules">入場須知</button>' + (ppsOn() ? '<button data-sact="ppstaff">📸 工作人員：拍照掃碼</button>' : '') + '<button data-sact="close">關閉</button></div>');
    if (ppsOn()) loadScan().catch(function () {});
  }
  function sharedItems(ev) { var x = bt(ev); return (x && x.shared) || []; }
  function shLbl(ev) { return ev && (ev.tiers || []).length > 1 ? '全票種共享' : '所有入場者共享'; }
  function sharedHTML(ev) { var a = sharedItems(ev); return a.length ? '<div class="tkb-share"><b>' + shLbl(ev) + '</b><span>' + a.map(esc).join("・") + '</span></div>' : ""; }
  function sharedList(ev) { var a = sharedItems(ev); return a.length ? '<div class="pt">' + shLbl(ev) + '</div><ul>' + a.map(function (p) { return '<li><i>' + ic(perkIcon(p), "bi") + '</i>' + esc(p) + '</li>'; }).join("") + '</ul>' : ""; }
  function refundBy(ev) { var d = ev && ev.startAt ? new Date(Date.parse(ev.startAt) - 10 * 864e5 + 8 * 3600e3) : null; return d && !isNaN(d) ? (d.getUTCMonth() + 1) + "/" + d.getUTCDate() : ""; }
  function refundFrom(ev) { var d = ev && ev.startAt ? new Date(Date.parse(ev.startAt) - 9 * 864e5 + 8 * 3600e3) : null; return d && !isNaN(d) ? (d.getUTCMonth() + 1) + "/" + d.getUTCDate() : ""; }   // B590：這天起不能退
  function termsFor(ev) { var d = refundBy(ev); return d ? C.terms.replace("演出日前 10 日前", "演出日前 10 日（" + d + "）前") : C.terms; }
  function n14SameRules(note, ev) {
    return !!(note && ev && note.event === ev.id && note.version === R14.v && note.en === sxEN() &&
      note.identity === n14Reads.account && performance.now() < note.until && !document.hidden);
  }
  function n14ViewRules(ev) {
    var note = { event: ev.id, version: R14.v, en: sxEN(), identity: n14Reads.account, until: performance.now() + 300000 };
    n14Reads.review = null;
    var page = r14Open(R14, false, function () {
      if (page && page.__read && n14SameRules(note, ev)) n14Reads.review = note;
    });
  }
  function buyTermsSheet() {
    var ev = buyEvent((S.buy || {}).evId) || buyEv(); if (!ev) return; if (is14(ev)) return n14ViewRules(ev);
    sheet('<div class="tkb-terms"><div class="tk-eyebrow">Terms</div><h3>購票須知</h3>' + termsBodyHTML(ev) + '</div><button class="tk-btn p" data-sact="close">知道了</button>');
    var bx = sheetEl && sheetEl.querySelector(".tk-box"); if (bx) bx.classList.add("tkb-shbox");
  }
  function termsBodyHTML(ev) {   // B437T：彈窗和付款前的購票須知共用同一份內容
    var d = refundBy(ev), tiers = ev.tiers || [];
    var multiT = tiers.some(function (t) { return t.key === "vvip" || t.key === "vip"; });
    var li = function (a) { return '<li>' + a + '</li>'; };
    /* B465T（CÉON 11/08）：活動頁已經寫過的（日期、地點、名額、票價、這張票包含什麼）不再重複；多種票種時才列各票種福利 */
    var day = (bt(ev).info || {}).day || [];
    return (multiT ? '<div class="pt">票種福利</div><ul>' + (sharedItems(ev).length ? li(shLbl(ev) + '：' + sharedItems(ev).map(esc).join("、")) : '') +
        tiers.map(function (t) { return li('<b>' + esc(t.name) + '</b>（' + nt(t.price) + '，編號 ' + num3(t.numFrom) + '–' + num3(t.numTo) + '）：' + (t.perks || []).map(esc).join("、")); }).join("") + '</ul>' : '') +
      (day.length ? '<div class="' + ((bt(ev).info || {}).key && bt(ev).info.key.upd ? 'la-upd-t' : '') + '"><div class="pt">當天須知' + ((bt(ev).info || {}).key && bt(ev).info.key.upd ? '<span class="la-upd-tag">' + esc(bt(ev).info.key.upd) + '</span>' : '') + '</div><ul>' + day.map(function (x) { return li(esc(x)); }).join("") + '</ul></div>' : '') +
      '<div class="pt">限購與入場</div><ul>' + li(esc(BUY_TEXT.limitNote) + '。') + li(multiT ? '購票時需填寫稱呼，僅用於本活動（報到與 VVIP 海報署名）。' : '購票時需填寫真實姓名，僅用於本活動（報到使用）。') + li('購票時需填寫手機號碼，僅用於本活動現場核對（姓名＋手機後 4 碼）。') + (multiT ? li('入場順序：VVIP → VIP → 一般，各批次依現場引導入場，' + (seatEv(ev) ? '依票面座位入座。' : '場內自由入座。')) : li(seatEv(ev) ? '依現場引導入場，依票面座位入座。' : '依現場引導入場，場內自由入座。')) + li('入場憑 App「我的票」或門票信裡的入場 QR，給工作人員掃描即完成入場。') + '</ul>' + entryTermsHTML(ev) +
      (multiT ? '<div class="pt">合照與照片</div><ul>' + li('VIP／VVIP：與 CHANCE 的合照由官方攝影師拍攝，自己的合格合照成片全數免費下載，無須另行加購；VVIP 的 60 秒一對一已含合照。') + li('合格成片＝經攝影團隊篩選、基本校色的高解析 JPEG，不含 RAW、失焦、閉眼、測試照或重複廢片；不代表延長互動時間或不限拍攝。') + li('全票種：全場大合照與主辦精選活動照免費下載。個人合照只提供給該票券持有人，不會放進共用相簿。') + li('生日牆合照（一般票加購 PhotoPass NT$390）：在現場為 CHANCE 布置的生日牆前與 CHANCE 合照一次，由官方攝影師拍攝，自己的合格成片全數下載；不加購不影響其他福利。') + li('照片上架時會寄 Email 通知。CHANCE App 是網頁 App，不用下載：任何手機瀏覽器打開 chance1228.com，用購票 Email 登入即可查看。') + '</ul>' : '<div class="pt">合照與照片</div><ul>' + li('生日牆全體合照、全場大合照由官方攝影師拍攝，主辦精選活動照免費下載。') + li('照片上架時會寄 Email 通知。CHANCE App 是網頁 App，不用下載：任何手機瀏覽器打開 chance1228.com，用購票 Email 登入即可查看。') + '</ul>') +
      (multiT ? '<div class="pt">海報署名（VVIP）</div><ul>' + li('購票時填寫的稱呼，就是 CHANCE 在海報上署名使用的名字，請確認寫法。') + li('票券轉讓後，新持有人請於活動前來信 heartbeats0693@gmail.com 更新稱呼。') + '</ul>' : '') + mTermsHTML(ev) +
      '<div class="pt">退換票</div><ul>' + li('演出日前 10 日' + (d ? '（' + d + '）' : '') + '前可申請退票，手續費為票面金額 10%。') + li('演出日前 10 日內' + (refundFrom(ev) ? '（' + refundFrom(ev) + ' 起）' : '') + '不接受退換票，但可以在「我的票」轉讓給朋友。') /* B590 */ + li('活動取消，或有其他不可歸責於消費者的情形，全額退款、不收手續費（具體適用條文以正式公告為準）。') + li('票券可在「我的票」用「轉讓給朋友」換人。') + li('非供自用、購票轉售圖利者，主辦單位得不予退換票。') + li(REFUND_TX) + li('信裡請註明購票 Email 與票號。') /* B565T */ + '</ul>' +
      '<div class="pt">主辦單位</div><ul>' + li('名稱：微風廣場實業股份有限公司') + li('統一編號：89477962') + li('代表人：黃瑞姸') + li('地址：臺北市松山區復興南路1段39號') + '</ul>' +   /* B469T（CÉON 11/09）：主辦是微風；B483T（CÉON 11/10）：「售票代辦」那段不放，只寫主辦單位（客服信箱在上面退票那條） */
      '<div class="nt">' + esc(BUY_TEXT.note) + '</div>';
  }
  function rulesSheet() {
    if (is14(curEv())) return c14RulesSheet();
    /* B494T（CÉON 11/11）：入場須知改寫，拿掉已經沒有的內容（開場 2 小時失效、拍照用 QR、VIP／VVIP、PhotoPass 加購）；英文 App 顯示英文 */
    var en = sxEN();
    var L = en ? [
      "Your entry QR appears in My tickets right after purchase and is also in your ticket email.",
      "Doors open 14:00. Staff scan your QR at the entrance. After scanning, the ticket shows “Checked in”. You’ll get a HI FIVE wristband at entry.",
      "At check-in we may confirm your name and the last 4 digits of your mobile number.",
      "Transfer: create a one-time link (valid 10 minutes). Once your friend accepts, the ticket is theirs and your QR stops working. Transfers close 3 hours before the show.",
      "Your friend doesn’t need the album. They receive the ticket with their email: in My tickets, tap “+ Add ticket” and scan the QR or enter the code.",
      "The official photographer takes the group photos. The full-room group photo and selected event photos are free to download; we’ll email you when they’re up.",
      "If the signal at the venue is weak, open this ticket before you go in."
    ] : [
      "購票成功後，入場 QR 會立即出現在「我的票」，也會附在門票信裡",
      "14:00 開放入場，給工作人員掃 QR 就完成入場，掃過後票會顯示「已入場」；入場時會發 HI FIVE 互動手環",
      "入場時可能會核對姓名和手機後 4 碼",
      "轉讓：產生一次性連結（10 分鐘有效），朋友接受後票就是他的，你的 QR 立即失效；開演前 3 小時起停止轉讓",
      "沒買過專輯的朋友也能用 email 收票；收票在「我的票」按「＋ 加入票券」掃 QR 或輸代碼",
      "現場由官方攝影師拍合照；全場大合照與精選活動照免費下載，照片上傳後會寄信通知",
      "會場訊號不好的話，進場前先打開這張票"
    ];
    sheet('<div class="tk-eyebrow">Entry</div><h3>' + (en ? 'Entry information' : '入場須知') + '</h3><div class="tk-hint" style="color:rgba(255,255,255,.8);line-height:1.8">' +
      L.map(function (x) { return '・' + esc(x); }).join('<br>') + '</div>' +
      '<button class="tk-btn p" data-sact="close">' + (en ? 'Got it' : '知道了') + '</button>');
  }
  function transferConfirm() {
    if (n14Sending && n14Sending.owner === S.session) return toast(o14L("正在產生轉讓連結，請稍候。","Creating transfer link. Please wait."));
    var t = ticketById(S.sel), owner = S.session; if (!t) return;
    sheet('<div class="tk-big"><div class="ic">↗</div><div class="tk-eyebrow">Transfer</div><h3>' + (sxEN() ? 'Transfer this ticket to a friend?' : '要把這張票轉讓給朋友？') + '</h3>' + n14SendLabel(t) + '<div class="tk-hint">' + esc(t.event ? t.event.name : t.id) + (t.seatId ? '<br>' + (sxEN() ? "Seat " : "座位 ") + '<b>' + esc(seatTag(t)) + '</b>' : '') + '<br><br>' + (sxEN() ? 'The transfer link is valid for 10 minutes. The moment your friend accepts, <b style="color:#e7a3a3">your ticket stops working</b> and leaves My tickets.' : '轉讓連結 10 分鐘內有效。朋友接受的那一刻，<b style="color:#e7a3a3">你原本的票會立即失效</b>，並從「我的票」消失。') + '</div></div>' +
      '<button class="tk-btn p tk-holdbtn" type="button" data-hold="transfer-go"><span class="ht">' + (sxEN() ? 'Hold 1 sec · Create transfer link' : '按住 1 秒・產生轉讓連結') + '</span><span class="hf" aria-hidden="true"><span class="ht2">' + (sxEN() ? 'Hold 1 sec · Create transfer link' : '按住 1 秒・產生轉讓連結') + '</span></span></button><div class="tk-hold-hint" id="tk-hold-hint">' + (sxEN() ? 'Keep holding until the gold fills up' : '按住不放，金色填滿才會送出') + '</div><button class="tk-btn g" data-sact="close">' + (sxEN() ? 'Cancel' : '取消') + '</button>');
    holdBind(sheetEl && sheetEl.querySelector('[data-hold="transfer-go"]'), 1000, function () {
      var current = ticketById(t.id);
      if (is14(t.eventId) && (!n14CanSend(current,owner) || current.tier !== t.tier || current.ver !== t.ver)) {
        closeSheet(); toast(o14L("票券狀態有變，請重新選票","Ticket changed. Please select it again.")); return;
      }
      closeSheet(); startTransfer(t.id);
    });   // B385T：轉讓送出後不能收回 → 按住才送出
  }
  function orderSheet(key) {
    var i = merchItems().filter(function (x) { return x.key === key; })[0]; if (!i) return;
    var bd = i.type === "digital" ? "這是數位商品，沒有配送。用同一個 email 在任何裝置登入都能使用。" : (i.order ? "訂單編號：" + esc(i.order) + "<br>" : "") + "出貨進度會以 email 通知，訂單編號在購買確認信裡。需要修改收件資訊請直接回覆那封信。";
    sheet('<div class="tk-eyebrow">Order</div><h3>配送與訂單資訊</h3><div class="tk-hint" style="line-height:1.8">' + bd + '</div><button class="tk-btn p" data-sact="close">關閉</button>');
  }
  function navTo(screen) { closeAll(); var nb = $(C.navSel[screen]); if (nb) nb.click(); }
  function curEv() { var t = ticketById(S.sel); return t ? Object.assign({}, eventById(t.eventId) || {}, t.event || {}) : null; }
  function downloadICS() {
    var ev = curEv(); if (!ev || !startMs(ev)) return;
    var f = function (ms) { return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CHANCE//THE SKY//ZH", "BEGIN:VEVENT", "UID:" + ev.id + "@chance1228.com", "DTSTAMP:" + f(Date.now()), "DTSTART:" + f(startMs(ev)), "DTEND:" + f(startMs(ev) + 4 * 3600e3),
      "SUMMARY:" + (ev.name || "CHANCE"), "LOCATION:" + (ev.venue || ""), "DESCRIPTION:入場 QR 在 CHANCE app → SHOP → 我的票，也附在門票信裡", "BEGIN:VALARM", "TRIGGER:-PT3H", "ACTION:DISPLAY", "DESCRIPTION:入場 QR 已經出現", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    var url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })), a = document.createElement("a");
    a.href = url; a.download = (ev.name || "CHANCE") + ".ics"; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1000);
  }
  function openMap() {
    var ev = curEv(); var q = "台北 " + String((ev && ev.venue) || "微風影城").replace(/\s*(\d+\s*樓\s*)?[A-Z]\s*廳$/, "");
    window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q), "_blank");   // B420T（CÉON 11/04）：一律用 Google Maps，iPhone 不再開 Apple 地圖
  }
  function merchBuy(key) {
    var i = merchItems().filter(function (x) { return x.key === key; })[0]; if (!i) return;
    var b = document.querySelector('#merch-list [data-merch="' + i.idx + '"]');   // 沿用 app 原本的購買流程
    if (b) { closeAll(); b.click(); } else toast("這件商品目前還不能購買");
  }

  /* ════════════════════════════════════════════════════════════════
     B251T · 提前排隊（票券開賣前）
     粉絲留 email → 後端 the-sky-shop /queue/join 發號碼（同一 email 只有一個號碼）。
     開賣時由站主依號碼寄信通知。後端沒上線 → 只提示稍後再試，不會壞。
     ════════════════════════════════════════════════════════════════ */
  var Q_API = window.THE_SKY_SHOP_API || "https://the-sky-shop.anthonywen0693.workers.dev";
  var QS = { ev: null, email: "", busy: false };
  function qKey(id) { return "tk:q:" + id; }
  function qNo(id) { var v = Number(lsGet(qKey(id)) || 0); return v > 0 ? v : 0; }
  function qPad(n) { return ("00" + n).slice(-3); }
  function qRefresh() { try { render(); } catch (e) {} ["buy", "wallet"].forEach(function (n) { try { renderLayer(n); } catch (e) {} }); }
  function qOpen(ev) {
    if (!ev || !ev.id) return;
    QS.ev = ev; QS.email = QS.email || myEmail();
    var w = document.getElementById("cx-shop");
    if (!w) { w = document.createElement("div"); w.id = "cx-shop"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); document.body.appendChild(w); }
    w.setAttribute("aria-label", "提前排隊");
    if (!w.__q) { w.__q = 1; w.addEventListener("click", qClick); w.addEventListener("input", function (e) { if (e.target && e.target.getAttribute("data-qf") === "email") QS.email = e.target.value; }); w.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target && e.target.getAttribute("data-qf") === "email") { e.preventDefault(); var b = w.querySelector('[data-q="join"]'); if (b) qJoin(b); } }); }
    qRender();
    requestAnimationFrame(function () { w.classList.add("in"); });
    hap(8);
  }
  function qShell(body, foot) {
    var w = document.getElementById("cx-shop"); if (!w) return;
    w.innerHTML = '<div class="cxs-back" data-q="close"></div><div class="cxs-sheet' + (foot ? '' : ' cxs-done') + '">' +
      '<div class="cxs-hd"><span>提前排隊</span><button type="button" data-q="close" aria-label="關閉">✕</button></div>' +
      '<div class="cxs-body">' + body + '</div>' +
      '<div class="cxs-foot">' + (foot || '<button type="button" class="cxs-cta" data-q="close">好</button>') + '</div></div>';
  }
  function qRender(msg) {
    var ev = QS.ev, n = qNo(ev.id), name = ev.name || "CHANCE 活動";
    var seats = ev.capacity ? ev.capacity + ' 席' : '座位';
    if (n) return qShell('<p class="cxs-big">你是第 ' + qPad(n) + ' 位</p><p><b>排隊的人會比公開開賣提早 24 小時收到購買通知，可以先買。</b>通知會依排隊順序寄到你的 email，不用重複排隊。</p><p class="q-sm">' + esc(seats) + '數量有限，收到通知請盡快購買。</p>');
    qShell('<p class="cxs-big">排隊，提早 24 小時買票</p><p>' + esc(name) + ' 還沒開賣。留下 email 拿到排隊號碼，<b>公開開賣前 24 小時，排隊的人會先收到購買通知，可以先買。</b></p>' +
      '<label class="cxs-f"><span>Email（開賣通知寄到這裡）</span><input data-qf="email" type="email" autocomplete="email" autocapitalize="off" inputmode="email" maxlength="120" value="' + esc(QS.email || "") + '"></label>' +
      '<p class="q-sm">同一個 email 只會有一個號碼；' + esc(seats) + '數量有限，收到通知請盡快購買。</p><p class="cxs-msg" role="alert">' + esc(msg || "") + '</p>',
      '<button type="button" class="cxs-cta" data-q="join">加入排隊</button>');
    var inp = document.querySelector('#cx-shop [data-qf="email"]'); if (inp && !QS.email) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 300);
  }
  function qClose() { var w = document.getElementById("cx-shop"); if (!w) return; w.classList.remove("in"); setTimeout(function () { if (w.parentNode && !w.classList.contains("in")) w.innerHTML = ""; }, 260); }
  function qClick(e) {
    var b = e.target.closest && e.target.closest("[data-q]"); if (!b) return;
    var a = b.getAttribute("data-q");
    if (a === "close") return qClose();
    if (a === "join") return qJoin(b);
  }
  function qJoin(btn) {
    if (QS.busy) return;
    var ev = QS.ev, em = String(QS.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return qRender("請輸入正確的 email");
    QS.busy = true; btn.disabled = true; btn.textContent = "排隊中…";
    fetch(Q_API + "/queue/join", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ event: ev.id, email: em, title: ev.name || "" }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        QS.busy = false;
        if (!j || !j.ok || !j.no) return qRender((j && j.message) || "排隊暫時無法使用，請稍後再試");
        lsSet(qKey(ev.id), String(j.no)); if (!lsGet(K.email)) lsSet(K.email, em);
        hap(15); qRender(); qRefresh();
      }).catch(function () { QS.busy = false; qRender("排隊暫時無法使用，請稍後再試"); });
  }
  /* B459T（CÉON 11/08）：開賣前先登入。原本的「提前排隊」改成用 email 驗證碼登入購票帳號，開賣時直接選位、不用在搶票當下等驗證碼。
     登入後順便登記開賣提醒（沿用排隊後台，不顯示號碼）。首頁的提醒條（test.html）點了也會叫這裡 */
  function preIn() { if (!S.session) S.session = lsGet(K.sess); return !!S.session; }
  /* 開賣時間跟後台走（活動的 saleAt）；手機時鐘不準也用後台的時間算 */
  var clkOff = 0, clkRtt = -1;
  function clkSync(now, t0) { if (!(now > 0)) return; var r = Date.now() - t0, o = now - t0 - r / 2; if (r < 0) return; if (clkRtt < 0 || r <= clkRtt || Math.abs(o - clkOff) > r + clkRtt) { clkRtt = r; clkOff = o; } }   /* 只採用來回最快那次；回覆晚到不會讓倒數變慢 */
  function saleAt14() { var e = eventById("meet-20270214"); return e && e.saleAt ? Date.parse(e.saleAt) || 0 : 0; }
  function saleLeft() { return saleAt14() - (Date.now() + clkOff); }
  function saleShort(en) { var t = saleAt14(); if (!t) return en ? "Not on sale yet" : "尚未開賣"; var x = new Date(t).toISOString(); return en ? "On sale " + md(x) + " " + hm(x) + " (Taipei)" : md(x) + "（" + wk(x).slice(-1) + "）" + hm(x) + " 開賣"; }
  function saleTx(en) { return saleShort(en); }
  /* B576T（CÉON 11/15）：開賣倒數。開賣前的按鈕下面放一行「距離開賣 N 天 時:分:秒」，每秒更新；時間到就重抓一次活動（開賣要後台按，按了才會變成購票） */
  var cdTimer = 0, cdFired = 0;
  function cdText(en) {
    var ms = saleLeft(); if (!saleAt14()) return saleShort(en);
    if (ms <= 0) return en ? "It’s time — updating…" : "開賣時間到了，正在更新…";
    var t = Math.floor(ms / 1000), d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), sec = t % 60, p2 = function (n) { return (n < 10 ? "0" : "") + n; };
    return (en ? "Opens in " + (d ? d + "d " : "") : "距離開賣 " + (d ? d + " 天 " : "")) + p2(h) + ":" + p2(m) + ":" + p2(sec);
  }
  function cdTick() {
    var els = document.querySelectorAll("[data-cd]"); if (!els.length) { clearInterval(cdTimer); cdTimer = 0; return; }
    var tx = cdText(sxEN()), pr = cdParts();
    for (var i = 0; i < els.length; i++) { var k = els[i].getAttribute("data-cd"), v = k && pr[k] != null ? pr[k] : k === "lbl" ? cdLabel(sxEN()) : tx; if (els[i].textContent !== v) els[i].textContent = v; }
    if (saleAt14() && saleLeft() <= 0 && cdFired !== saleAt14()) { cdFired = saleAt14(); var tries = 0; (function go() { try { evReload().then(function () { if (evPre() && evShown() && ++tries < 6) setTimeout(go, 1500); }); } catch (e) {} })(); }
  }
  function cdParts() { var t = Math.max(0, Math.floor(saleLeft() / 1000)), p2 = function (n) { return (n < 10 ? "0" : "") + n; }; return { d: p2(Math.floor(t / 86400)), h: p2(Math.floor(t % 86400 / 3600)), m: p2(Math.floor(t % 3600 / 60)), s: p2(t % 60) }; }
  function cdLabel(en) { return !saleAt14() ? saleShort(en) : saleLeft() <= 0 ? (en ? "It’s time — updating…" : "開賣時間到了，正在更新…") : saleShort(en); }
  /* B578T（CÉON 11/15 選 B）：倒數四格（天／時／分／秒大數字），上面一行開賣時間 */
  function cdBoxes(cls) {
    if (!saleAt14()) return '<span class="cdb ' + (cls || "") + '"><span class="cdb-l">' + esc(saleShort(sxEN())) + '</span></span>';
    if (!cdTimer) cdTimer = setInterval(cdTick, 1000); setTimeout(cdTick, 0);
    var en = sxEN(), pr = cdParts(), U = en ? { d: "days", h: "hrs", m: "min", s: "sec" } : { d: "天", h: "時", m: "分", s: "秒" };
    return '<span class="cdb ' + (cls || "") + '"><span class="cdb-l" data-cd="lbl">' + esc(cdLabel(en)) + '</span><span class="cdb-r">' + ["d", "h", "m", "s"].map(function (k) { return '<span class="cdb-x"><b data-cd="' + k + '">' + pr[k] + '</b><i>' + U[k] + '</i></span>'; }).join("") + '</span></span>';
  }
  function cdHTML(cls) { if (!cdTimer) cdTimer = setInterval(cdTick, 1000); setTimeout(cdTick, 0); return '<span class="' + (cls || "tk-cd") + '" data-cd aria-live="off">' + esc(cdText(sxEN())) + '</span>'; }   /* B575T（CÉON 11/15）：全部只寫「11月22日下午1點準時開賣」 */   /* B573T（CÉON 11/15）：開賣前所有地方都寫這一句 */
  function preLbl(en) { return saleShort(en); }   /* B575T：只寫開賣時間，不提登入 */
  function preSaleText(ev) { var i = ev && BUY_TEXT[ev.id] && BUY_TEXT[ev.id].info; return i && i.key && i.key.sale || ""; }   /* B563T：原本也叫 preSale，跟後面「還沒開賣嗎」的 preSale(ev) 同名、被蓋掉，登入提示會印出「true。」→ 改名 */
  function preQuiet(ev) {
    var em = S.email; if (!ev || !ev.id || !em || qNo(ev.id)) return;
    fetch(Q_API + "/queue/join", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ event: ev.id, email: em, title: ev.name || "" }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok && j.no) lsSet(qKey(ev.id), String(j.no)); }).catch(function () {});
  }
  function preLogin(ev) {
    ev = ev || {};
    var sale = preSaleText(ev), done = function () {
      sheet('<div class="tk-big"><div class="ic">✓</div><h3>已登入</h3><div class="tk-hint">' + esc(maskEmail(S.email)) + '<br><br>' + (sale ? esc(sale) + '。' : '') + '開賣時打開 App 就能直接選位，不用再收驗證碼。</div></div><button class="tk-btn p" data-sact="close">好</button>');
      preQuiet(ev); qRefresh();
    };
    ensureSession().then(function (ok) {
      if (ok) return done();
      sheet('<h3>開賣前先登入</h3><div class="tk-hint">' + (sale ? esc(sale) + '。' : '') + '先登入好，開賣時直接選位，不用在搶票當下等驗證碼。</div>' + loginPartHTML("登入") + '<button class="tk-btn g" data-sact="close">取消</button>');
      bindLogin2(function () { loadMine(true); done(); });
    });
  }
  /* 換手機／清掉資料：已知 email 就向後端查回號碼（不新增排隊） */
  var qSynced = 0;
  function qSync() {
    var em = myEmail(); if (!em || qSynced) return; qSynced = 1;
    (S.events || []).forEach(function (ev) {
      if (!ev || !ev.id || qNo(ev.id) || ev.onSale) return;
      fetch(Q_API + "/queue/me?event=" + encodeURIComponent(ev.id) + "&email=" + encodeURIComponent(em), { cache: "no-store" }).then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.ok && j.no) { lsSet(qKey(ev.id), String(j.no)); qRefresh(); } }).catch(function () {});
    });
  }
  (function () { if (document.getElementById("q-style")) return; var st = document.createElement("style"); st.id = "q-style"; st.textContent = "#cx-shop .q-sm{font-size:12.5px;color:#8f887b;line-height:1.7;margin:8px 0 0}#cx-shop .cxs-body p{margin:0 0 10px}"; document.head.appendChild(st); })();

  /* ════════════════════════════════════════════════════════════════
     B250T · 購買周邊（CHANCE 官方卡包）
     商品／價格／運費／能不能買 全部由後端 /shop/items 決定；前端只負責畫面。
     後端還沒上線或還沒開賣 → 卡片顯示「即將開賣」，按了只提示，不會壞。
     ════════════════════════════════════════════════════════════════ */
  var CSS279 = "/* B280T 周邊 02／03（01 用原版 sv3） */  /* 02／03 共用 */ .tk-layer[data-layer=cxd],.tk-layer[data-layer=cxc],.tk-layer[data-layer=mxc]{--bg:#0B0A09;--bg-top:#1a1610;padding:0 0 env(safe-area-inset-bottom);scroll-padding:72px 0 104px} .cx9 input:disabled,.cx9 select:disabled,.cx9 textarea:disabled{opacity:.6} .cx9{--g:#D9B87E;--g2:#E8C98C;--ink:#F3EEEA;--soft:#CFC7BA;--mut:#A39B8E;--line:rgba(217,184,126,.26);min-height:100%;display:flex;flex-direction:column;color:var(--ink);font-family:-apple-system,\"PingFang TC\",\"Noto Sans TC\",sans-serif;padding:0 18px} .cx9-bar{position:sticky;top:0;z-index:3;display:grid;grid-template-columns:48px 1fr 48px;align-items:center;margin:0 -18px 6px;padding:calc(6px + env(safe-area-inset-top)) 8px 6px;background:linear-gradient(#0B0A09 72%,rgba(11,10,9,0))} .cx9-back{width:48px;height:48px;border:0;background:none;color:var(--ink);font-size:32px;line-height:1;cursor:pointer} .cx9-t{margin:0;text-align:center;font-family:\"Noto Serif TC\",\"Songti TC\",serif;font-weight:600;font-size:19px;letter-spacing:.08em;color:var(--ink)} .cx9-logo{justify-self:end;width:40px;height:40px;object-fit:contain;margin-right:4px} .cx9-hero{display:flex;justify-content:center;align-items:center;margin:2px -18px 0;padding:18px 0 22px;background:radial-gradient(60% 70% at 50% 45%,#2a251d 0%,#0B0A09 72%)} .cx9-hero img{width:min(56vw,250px);aspect-ratio:399/720;object-fit:contain;filter:drop-shadow(0 22px 32px rgba(0,0,0,.65))} .cx9-eb{margin:10px 0 4px;padding-top:12px;border-top:1px solid var(--line);font:500 13px/1.3 \"Bodoni Moda\",Georgia,serif;letter-spacing:.16em;color:var(--mut)} .cx9-name{margin:0;font-family:\"Noto Serif TC\",\"Songti TC\",serif;font-weight:600;font-size:27px;line-height:1.3;color:var(--ink)} .cx9-sub{margin:4px 0 0;font-size:17px;color:var(--soft)} .cx9-price{margin:10px 0 4px;font:500 28px/1.2 \"Bodoni Moda\",Georgia,serif;color:var(--g2)} .cx9-price small{font:400 17px/1 -apple-system,\"PingFang TC\",sans-serif;color:var(--soft)} .cx9-ship{list-style:none;margin:8px 0 14px;padding:0;display:flex;flex-wrap:wrap;gap:6px 18px} .cx9-ship li{font-size:16px;line-height:1.5;color:var(--soft)} .cx9-ship .ic{margin-right:6px;filter:grayscale(1) brightness(1.4)} .cx9-acc{margin:0 0 10px;border:1px solid var(--line);border-radius:14px;background:#121010} .cx9-acc summary{list-style:none;display:flex;align-items:center;justify-content:space-between;min-height:54px;padding:0 16px;font-size:17px;color:var(--ink);cursor:pointer} .cx9-acc summary::-webkit-details-marker{display:none} .cx9-acc summary::after{content:\"›\";font-size:24px;color:var(--soft);transition:transform .2s} .cx9-acc[open] summary::after{transform:rotate(90deg)} .cx9-acc-b{padding:0 16px 14px} .cx9-acc-b p{margin:0 0 8px;font-size:16px;line-height:1.7;color:var(--soft)} .cx9-acc-b b{color:var(--ink);font-weight:600} .cx9-ln{min-height:44px;padding:0;border:0;background:none;color:var(--g);font:inherit;font-size:16px;text-decoration:underline;text-underline-offset:3px;cursor:pointer} .cx9-foot{position:sticky;bottom:0;z-index:2;margin:auto -18px 0;padding:12px 18px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(rgba(11,10,9,0),#0B0A09 30%)} .cx9-cta{width:100%;min-height:54px;border:0;border-radius:999px;background:linear-gradient(90deg,#B8964F,#D6B66F 52%,#F0DCA8);color:#17130B;font:600 17px/1 -apple-system,\"PingFang TC\",sans-serif;letter-spacing:.06em;cursor:pointer} .cx9-cta[disabled]{opacity:.5;cursor:default} .cx9-cta i{font-style:normal} .tk-layer.cx9-kb .cx9-foot{position:static} /* 03 */ .cx9-sum1{display:flex;gap:16px;align-items:center;margin:4px 0 6px;padding:14px;border:1px solid var(--line);border-radius:16px;background:#121010} .cx9-sum1 img{flex:none;width:64px;height:112px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6))} .cx9-sum1-t{min-width:0} .cx9-sum1-t b{display:block;font-family:\"Noto Serif TC\",\"Songti TC\",serif;font-weight:600;font-size:18px;line-height:1.35;color:var(--ink)} .cx9-sum1-t>span{display:block;margin:2px 0 8px;font-size:16px;color:var(--g2)} .cx9-sum1-t small{display:block;margin-top:6px;font-size:14px;color:var(--mut)} .cx9-qty{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:12px} .cx9-qty button{width:46px;height:46px;border:0;background:none;color:var(--g2);font-size:22px;cursor:pointer} .cx9-qty button[disabled]{opacity:.3;cursor:default} .cx9-qty output{min-width:38px;text-align:center;font-size:18px;font-weight:600;color:var(--ink)} .cx9-h3{margin:18px 0 8px;font-family:\"Noto Serif TC\",\"Songti TC\",serif;font-weight:600;font-size:17px;letter-spacing:.08em;color:var(--g)} .cx9-mth{display:grid;grid-template-columns:1fr 1fr;gap:10px} .cx9-mth button{display:flex;align-items:center;gap:10px;min-height:64px;padding:10px 12px;border:1px solid rgba(255,255,255,.16);border-radius:14px;background:#121010;color:var(--soft);text-align:left;cursor:pointer} .cx9-mth button.on{border-color:var(--g);background:rgba(217,184,126,.08);color:var(--ink)} .cx9-mth i{flex:none;width:20px;height:20px;border-radius:50%;border:1.5px solid rgba(255,255,255,.5)} .cx9-mth .on i{border-color:var(--g);box-shadow:inset 0 0 0 4px #121010;background:var(--g)} .cx9-mth b{display:block;font-size:17px;font-weight:600;color:inherit} .cx9-mth small{display:block;margin-top:2px;font-size:14px;color:var(--mut);text-wrap:balance} .cx9-form{border:1px solid var(--line);border-radius:16px;background:#121010;padding:6px 14px} .mx-ro-h{display:block;margin-top:6px;font-size:15px;line-height:1.5;color:#a39a91}.cx9-row{display:grid;grid-template-columns:88px 1fr;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06)} .cx9-row:last-child{border-bottom:0} .cx9-row>span{font-size:16px;color:var(--soft)} .cx9 input,.cx9 select,.cx9 textarea{width:100%;box-sizing:border-box;min-height:48px;padding:10px 12px;border:1px solid rgba(255,255,255,.16);border-radius:12px;background:#0B0A09;color:var(--ink);font:400 16px/1.4 -apple-system,\"PingFang TC\",sans-serif !important;font-size:16px !important;outline:none;-webkit-appearance:none;appearance:none} .cx9 select{background-image:linear-gradient(45deg,transparent 50%,#CFC7BA 50%),linear-gradient(135deg,#CFC7BA 50%,transparent 50%);background-position:calc(100% - 18px) 21px,calc(100% - 13px) 21px;background-size:5px 5px;background-repeat:no-repeat;padding-right:32px} .cx9 textarea{resize:none} .cx9 input::placeholder,.cx9 textarea::placeholder{color:#7d766c} .cx9 input:focus,.cx9 select:focus,.cx9 textarea:focus{border-color:var(--g);box-shadow:0 0 0 3px rgba(217,184,126,.2)} .cx9 [aria-invalid=true]{border-color:#FF8F7A;box-shadow:0 0 0 1px rgba(255,143,122,.35)} .cx9-err{margin:10px 0 0;font-size:15px;font-weight:600;line-height:1.5;color:#FF8F7A} .cx9-err[hidden],.cx9-st[hidden]{display:none} .cx9-total{margin:16px 0 0;padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:#121010} .cx9-total div{display:flex;justify-content:space-between;margin:4px 0;font-size:16px;color:var(--soft)} .cx9-total .tot{margin-top:10px;padding-top:10px;border-top:1px solid var(--line);align-items:baseline} .cx9-total .tot span{font-size:17px;color:var(--g)} .cx9-total .tot b{font:500 26px/1.1 \"Bodoni Moda\",Georgia,serif;color:var(--g2)} .cx9-note{margin:12px 0 0;padding-left:20px;font-size:15px;line-height:1.7;color:var(--mut)} .cx9-st{margin:14px 0 0;padding:14px 16px;border:1px solid #4A3F2C;border-radius:12px;background:#14110C} .cx9-st p{margin:0 0 4px;font-size:16px;line-height:1.55;color:#E6DFD3} .cx9-st .t{font-size:17px;font-weight:600;color:#F2C86B} @media (max-width:359px){.cx9-row{grid-template-columns:1fr;gap:4px}.cx9-mth{grid-template-columns:1fr}.cx9-name{font-size:24px}} @media (prefers-reduced-motion:reduce){.cx9-acc summary::after{transition:none}} /* B553T（CÉON 11/13）：返回＋標題往下移到測試條下面、靠近商品（周邊、卡包四頁同一個版型） */ #tk-test-banner ~ #tk-layers .tk-layer .cx9-bar{padding-top:calc(50px + env(safe-area-inset-top))} .cx9-bar + .cx9-h3{margin-top:8px} .tk-pass.tk-v2.tk-v2b.tk-v2c{aspect-ratio:1500/2260;max-width:min(100%,420px,calc((100vh - 92px) * .6637));max-width:min(100%,420px,calc((100dvh - 92px) * .6637));background:#4a0c14} .tk-v2.tk-v2b.tk-v2c .tk-v2-qr,.tk-v2.tk-v2b.tk-v2c .tk-v2-st{left:76.2%;top:72.6%;width:21%;height:13.94%;border-radius:6px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.25)} .tk-v2.tk-v2b.tk-v2c .tk-v2-qr canvas{left:7%;top:7%;width:86%;height:86%} .tk-v2.tk-v2b.tk-v2c .tk-v2-st{font-size:max(13px,2.8cqw)}.tk-v2.tk-v2b.tk-v2c .tk-v2-st span{font-size:max(13px,2.9cqw)} /* B563T：票面上的狀態字（已入場、已轉讓…）最小 13px */ .tk-v2.tk-v2b.tk-v2c .tk-v2-meta,.tk-v2.tk-v2b.tk-v2c .tk-v2-meta.has-seat{top:90.2%} .tk-v2.tk-v2b.tk-v2c .tk-v2-side{top:92.2%} .tk-sheet .tk-box .tk-hold-hint{margin:12px 0 18px;font-size:15px;line-height:1.5;color:#b3aa9c;min-height:0} .tk-sheet .tk-box .tk-holdbtn{margin-top:18px} /* B558T（CÉON 11/13）：轉讓視窗的提示字貼在按鈕上、擠在一起 → 上下拉開，字放大到 15px */ #sv3-mine .sv3-mine-tk .qr.stack{position:relative;background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#3a2a10} #sv3-mine .sv3-mine-tk .qr.stack i{position:absolute;width:78px;height:96px;border-radius:8px;background:#fff;border:1.5px solid #c9a96a;box-shadow:0 3px 8px rgba(0,0,0,.18)} #sv3-mine .sv3-mine-tk .qr.stack i:nth-child(1){transform:translate(-14px,-6px) rotate(-9deg)} #sv3-mine .sv3-mine-tk .qr.stack i:nth-child(2){transform:translate(14px,-6px) rotate(8deg)} #sv3-mine .sv3-mine-tk .qr.stack i:nth-child(3){transform:translateY(2px)} #sv3-mine .sv3-mine-tk .qr.stack b{position:relative;font:700 30px/1 Georgia,serif;color:#7a5a1e} #sv3-mine .sv3-mine-tk .qr.stack span{position:relative;margin-top:4px;font-size:14px;font-weight:600;color:#59401d} .tk-allqr{display:block;width:calc(100% - 32px);margin:14px 16px 0;min-height:52px;border:1.5px solid #d8bc80;border-radius:999px;background:#d8bc80;color:#17130b;font:700 17px/1 -apple-system,\"PingFang TC\",sans-serif} .tk-oneqr{margin:10px 16px 4px;text-align:center;font-size:15px;color:#cfc5b5} .tk-qrs .qb{max-height:92dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain} .tk-qrs .qtop{margin:48px 0 6px;text-align:center} .tk-qrs .qtop b{display:block;font-size:18px;color:#f0dcaa} .tk-qrs .qtop span{display:block;margin-top:6px;font-size:15px;color:#cfc5b5;line-height:1.5} .tk-qrs .tk-v2z.qa{margin-top:14px;padding:14px 16px 16px} .tk-qrs .tk-v2z.qa .qh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px} .tk-qrs .tk-v2z.qa .qh b{margin:0;font-size:17px} .tk-qrs .tk-v2z.qa .qh span{margin:0;font:700 17px/1.2 -apple-system,sans-serif;color:#7a5a1e} .tk-qrs .tk-v2z.qa .bx{width:min(100%,300px)} #sv3-mine .sv3-mine-tk.tka{all:unset;box-sizing:border-box;cursor:pointer;display:flex;width:100%;border-radius:18px;overflow:hidden;background:linear-gradient(135deg,#3a0b12,#1d0609);border:1px solid rgba(216,188,128,.45);box-shadow:0 16px 36px rgba(0,0,0,.5);color:#fff7e6;-webkit-tap-highlight-color:transparent} #sv3-mine .sv3-mine-tk.tka:active{transform:scale(.985)} #sv3-mine .tka .ph{width:118px;flex:none;background-size:cover;background-position:center top;min-height:168px} #sv3-mine .tka .bd2{flex:1;min-width:0;display:flex;flex-direction:column;padding:16px 14px 16px 16px} #sv3-mine .tka .k{font:500 13px/1 \"Bodoni Moda\",Georgia,serif;letter-spacing:.24em;color:#d8bc80} #sv3-mine .tka .h{display:block;font:600 21px/1.25 \"Noto Serif TC\",\"Songti TC\",serif;color:#fff7e6;margin-top:8px} #sv3-mine .tka .m{display:block;font-size:15px;color:#e6cfa6;margin-top:8px;line-height:1.5} #sv3-mine .tka .row{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;padding-top:12px;border-top:1px dashed rgba(216,188,128,.5)} #sv3-mine .tka .n{font:700 32px/1 Georgia,serif;color:#f0dcaa;white-space:nowrap} #sv3-mine .tka .n small{font:600 15px/1 -apple-system,sans-serif;color:#e6cfa6;margin-left:5px} #sv3-mine .tka .go{flex:none;background:#d8bc80;color:#17130b;border-radius:999px;padding:10px 14px;font-size:15px;font-weight:700;white-space:nowrap} #sv3-mine .tka .go.wait{background:transparent;border:1px solid rgba(216,188,128,.6);color:#e6cfa6} /* B563T：只有一張有座位的票（row.one）：座位號字小一點、間距收一點，還是放不下就把金色按鈕換到下一行靠右，不會被卡片邊緣裁掉（360px 寬也完整）；多張票的樣子不變。別的場次沒有生日會海報時，左邊放字 */ #sv3-mine .tka .row.one{flex-wrap:wrap;gap:6px}#sv3-mine .tka .row.one .n{font-size:22px}#sv3-mine .tka .row.one .n small{font-size:14px;margin-left:4px}#sv3-mine .tka .row.one .go{margin-left:auto;padding:10px 12px}#sv3-mine .tka .ph.no{display:flex;align-items:center;justify-content:center;background:#2b0a0f}#sv3-mine .tka .ph.no b{font:600 15px/1 Georgia,serif;letter-spacing:.2em;color:#d8bc80} .tk-qrs{position:fixed;inset:0;z-index:100001;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0);transition:background .3s ease} .tk-qrs.open{display:flex} .tk-qrs.in{background:rgba(0,0,0,.72)} .tk-qrs .qb{position:relative;width:100%;max-width:520px;box-sizing:border-box;padding:16px 18px calc(22px + env(safe-area-inset-bottom));background:#14110e;border-top:1px solid rgba(216,188,128,.4);border-radius:24px 24px 0 0;transform:translateY(100%);transition:transform .32s cubic-bezier(.2,.8,.2,1)} .tk-qrs.in .qb{transform:none} .tk-qrs .qx{position:sticky;top:10px;display:block;margin:-6px -6px -38px auto;width:44px;height:44px;border:1px solid rgba(216,188,128,.45);border-radius:50%;background:#2a2520;color:#f3eeea;font-size:20px;line-height:1;z-index:2} /* B563T：✕ 黏在卡片上方（好幾張 QR 往下滑也按得到）；位置跟原本一樣，底色改實心才不會被白色 QR 卡蓋到看不見 */ .tk-qrs .tk-v2z{margin-top:46px} .tk-qrs .tk-pager{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:46px 0 0;padding:6px;border-radius:999px;background:#120f0d;border:1px solid rgba(216,188,128,.55)} .tk-qrs .tk-pager + .tk-v2z{margin-top:12px} .tk-qrs .tk-pager span{font-size:16px;font-weight:600;color:#fff7e6} .tk-qrs .tk-pager span b{color:#f0dcaa} .tk-qrs .tk-pager button{width:44px;height:44px;border-radius:50%;border:0;background:#d8bc80;color:#120f0d;font-size:26px;font-weight:700;line-height:1} .tk-qrs .tk-pager button:disabled{background:#2a241f;color:#6f675b} .tk-qrs .tk-empty{margin:56px 0 8px;color:#e6dfd3;font-size:16px;text-align:center} @media (prefers-reduced-motion:reduce){.tk-qrs,.tk-qrs .qb{transition:none}} ";
  var SHOP_API = window.THE_SKY_SHOP_API || "https://the-sky-shop.anthonywen0693.workers.dev";   /* 卡包專用收款後端（獨立，不碰專輯／票務主後端） */
  var CX = { items: null, ship: null, tried: 0, loading: false, qty: 1, f: { method: "ship", country: "TW", name: "", phone: "", postal: "", addr: "" } };
  var CX_FALLBACK = { key: "cardpack-v1", short: "CHANCE 官方卡包 Vol.1", name: "CHANCE 官方卡包 Vol.1 無限可能 C.X.", price: 399, img: "shop-assets/cardpack-v1.webp", onSale: false, maxQty: 10 };
  function cxItem() { return (CX.items && CX.items[0]) || CX_FALLBACK; }
  function cxLoad() {
    if (CX.items || CX.loading || Date.now() - CX.tried < 60000) return;
    CX.loading = true; CX.tried = Date.now();
    fetch(SHOP_API + "/shop/items", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && j.items && j.items.length) { CX.items = j.items; CX.ship = j.ship; }
    }).catch(function () {}).then(function () { CX.loading = false; if (CX.items) render(); });
  }
  function cxCanBuy(i) { return !!(CX.items && i.onSale && !i.soldOut); }
  function cxNT(n) { return "NT$" + Number(n || 0).toLocaleString("en-US"); }
  function cxCountries() { return (CX.ship && CX.ship.countries) || [["TW", "台灣", "tw"]]; }
  function cxFee(code) {
    var c = cxCountries().filter(function (x) { return x[0] === code; })[0]; if (!c) return null;
    var z = CX.ship && CX.ship.zones && CX.ship.zones[c[2]]; return z ? Number(z.fee || 0) : (c[2] === "tw" ? 0 : null);   /* B490T：台灣運費也照後台（卡包台灣 80） */
  }
  function cxShipInfo() {   /* B279T：運費說明全部從 /shop/items 的 ship 算，不寫死 */
    var zs = (CX.ship && CX.ship.zones) || {}, fees = [];
    Object.keys(zs).forEach(function (k) { if (k !== "tw" && zs[k] && fees.indexOf(Number(zs[k].fee || 0)) < 0) fees.push(Number(zs[k].fee || 0)); });
    fees.sort(function (a, b) { return a - b; });
    var twFee = zs.tw ? Number(zs.tw.fee || 0) : null, tw = twFee === null ? "" : twFee === 0 ? "台灣免運" : "台灣運費 " + cxNT(twFee);
    var over = !fees.length ? "" : fees.length === 1 ? "海外運費 " + cxNT(fees[0]) : "海外運費 " + cxNT(fees[0]) + "–" + cxNT(fees[fees.length - 1]);
    var nOver = cxCountries().filter(function (c) { return c[2] !== "tw"; }).length;
    return { tw: tw, over: over, nOver: nOver, pick: cxPickOK() ? ((CX.ship.pickup.label || "生日會現場領取") + "・免運") : "" };
  }
  function cxMax() { var i = cxItem(); return i.left != null ? Math.min(i.maxQty || 10, i.left) : (i.maxQty || 10); }
  /* B362T（CÉON 11/01）：SHOP 第二區「購買周邊」＝常駐商品（小卡、信籤）＋生日限定周邊兩排；生日周邊也照舊可在購票結帳時加購（兩個入口、同一份庫存） */
  function bdMerchHTML() {
    var card = function (act, attrs, img, name, price, note, left, off, offLbl) {   /* B575T：offLbl＝停用時按鈕寫什麼（開賣前寫開賣時間） */
      return '<button class="sv3-bdm-it" data-act="' + act + '"' + attrs + (off ? ' disabled' : '') + '>' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : '') +
        '<b>' + esc(name) + '</b>' + (price ? '<em>' + esc(price) + '</em>' : '') + (note ? '<span>' + esc(note) + '</span>' : '') + (left ? (Array.isArray(left) ? '<small class="sv3-tags">' + left.map(function (t) { return '<u class="sv3-tag' + (t.cls ? ' ' + t.cls : '') + '">' + esc(t.t) + '</u>'; }).join('') + '</small>' : '<small>' + esc(left) + '</small>') : '') + '<i>' + (off ? (offLbl || "已售完") : "選這個") + '</i></button>';
    };
    var reg = [];
    cxLoad();   // 卡包資料（the-sky-shop）
    var ci = cxItem(); if (ci) { var can = cxCanBuy(ci); reg.push(card("cxl-pack", "", ci.img || CX_FALLBACK.img, ci.short || ci.name, ci.price ? cxNT(ci.price) : "", ci.soldOut ? "" : can ? cxShipInfo().tw : "敬請期待", "", ci.soldOut)); }
    if (lettersVisible() && SHOP_HOME_LETTERS) { var LF = SHOP_HOME_LETTERS; reg.push(card("shop-letters", "", LF.img, LF.title, "", LF.desc, LF.line, false)); }
    var bd = [], ev = buyEv(), mi = ev && ev.id ? mInfo(ev.id) : null;
    if (ev && ev.id && !mi) { S.mineMerchWait = 1; mEnsure(ev.id); }
    var bdPre = !!(mi && mi.m && !mi.m.open && ev && preSale(ev));   /* B575T（CÉON 11/15）：還沒開賣也把生日周邊放出來（價格＋開賣時間，不能選） */
    if (mi && mi.m && (mi.m.open || bdPre)) { var I = mi.m.items || {}; ["b", "h", "s"].filter(function (k) { return I[k]; }).forEach(function (k) { var it = I[k];
      var en2 = sxEN(), cut2 = mCut(mi), tg = [bdPre ? { t: saleShort(en2), cls: "rec pre" } : null, k === "h" ? { t: en2 ? "For overseas fans" : "海外粉絲專屬", cls: "rec" } : null, mPill2(it, cut2, en2, false)].filter(Boolean);   /* B575T：開賣前第一顆標籤寫開賣時間 */   // B384T：膠囊最多兩顆（推薦＋限量／剩 N 與期限合成一顆）   // B377T：真的限量數字＋推薦；B381T：改成膠囊標籤；B382T：推薦膠囊帶理由、加期限膠囊（後台沒給 cutoff 就寫「售完為止」，不自己編日期）；B383T：有 cutoff 時期限與售完為止合成一顆（半寬卡片用精簡版，完整「預購至 M/D 23:59・售完為止」在購買頁）；剩 N 仍只在 ≤10 時顯示（CÉON B373T 規則）
      bd.push(card("m-open-k", ' data-ev="' + esc(ev.id) + '" data-k="' + k + '"', it.img ? asset(it.img) : "", it.name, nt(it.price), k === "h" ? (en2 ? "Can’t attend? Shipped to your home" : "不能到場也收得到・寄到你家") : k === "b" ? (en2 ? "Pick up at the event · Ticket holders only" : (it.perk ? it.perk + "・" : "") + "需持有生日會門票") /* B584（CÉON 11/16）：A3 海報組要有門票才能買，卡片上先講 */ : (it.perk || ""), tg, bdPre || !(it.left > 0), bdPre ? saleShort(en2) : "")); }); }
    if (!reg.length && !bd.length) return "";
    return '<section class="sv3-sec" id="sv3-merch">' +
      '<div class="sv3-sec-hd"><span class="sv3-sec-num bd">' + esc(ticketsVisible() ? SHOP_TEXT.secMerch : "01 / MERCH") + '</span><i class="sv3-sec-line"></i></div>' +
      '<div class="sv3-bdm"><h2 class="sv3-block-h">' + esc(SHOP_TEXT.merchTitle) + '</h2>' +
      (reg.length ? '<p class="sv3-bdm-sub"><span>常駐商品</span></p><div class="sv3-bdm-grid">' + reg.join("") + '</div>' + cxRecheckHTML() : '') +
      (bd.length ? '<p class="sv3-bdm-sub sv3-bdm-sub2"><span>生日限定周邊</span>・<span>' + esc(ev.name || "CHANCE") + '</span>' + (mi && mCut(mi) ? '・<span>預購至 ' + esc(mCut(mi)) + '</span>' : '') + '</p><div class="sv3-bdm-grid">' + bd.join("") + '</div><p class="sv3-bdm-note">商品圖片為示意圖。A3 海報組可以現場領取或寄送，買票時也可以直接加購。</p>' : '') +
      '</div></section>';
  }
  function cxRecheckHTML() {   // B416T：還有沒確認的卡包訂單（24 小時內）→ 給一個手動重新查詢的入口
    var p = cxPending(); if (!p || !p.launched) return "";
    return '<button type="button" class="sv3-cx-recheck" data-act="cx-recheck" aria-label="查詢上一筆卡包訂單的付款狀態"><span>上一筆卡包訂單還沒查到付款</span><b>重新確認付款 ›</b></button>';
  }
  function cxHomeHTML() {
    var bd = bdMerchHTML(); if (bd) return bd;   // B361T
    cxLoad();
    var i = cxItem(), can = cxCanBuy(i), F = SHOP_HOME_FEATURE || {};
    if (lettersVisible() && SHOP_HOME_LETTERS) {   /* B312T：主打信 */
      var LF = SHOP_HOME_LETTERS;
      return '<section class="sv3-sec" id="sv3-merch">' +
        '<div class="sv3-sec-hd"><span class="sv3-sec-num bd">' + esc(ticketsVisible() ? SHOP_TEXT.secMerch : "01 / MERCH") + '</span><i class="sv3-sec-line"></i></div>' +
        '<button class="sv3-block" data-act="shop-letters">' +
          '<div class="sv3-grid sv3-merch-grid"><div><h2 class="sv3-block-h">' + esc(SHOP_TEXT.merchTitle) + '</h2>' +
            '<p class="sv3-block-m"><span class="ltf-t">' + esc(LF.title) + '</span><br>' + esc(LF.desc) + '<br><span class="num">' + esc(LF.line) + '</span></p></div><div aria-hidden="true"></div></div>' +
          '<span class="sv3-go on">' + esc(LF.cta) + ' <i>→</i></span>' +
          '<div class="sv3-merch-wrap ltf"><img src="' + esc(LF.img) + '" alt="玫瑰金信封"></div>' +
        '</button>' +
        '<button class="ltf-more" data-act="shop-buy">看全部周邊（卡包、信） <i>→</i></button>' +
      '</section>';
    }
    var sub = esc(F.title || i.short || i.name) + '<br>' + (F.line ? esc(F.line) : (i.soldOut ? '已售完' : can ? '<span class="num">' + cxNT(i.price) + '</span> · ' + esc(cxShipInfo().tw) : '敬請期待'));
    return '<section class="sv3-sec" id="sv3-merch">' +
      '<div class="sv3-sec-hd"><span class="sv3-sec-num bd">' + esc(ticketsVisible() ? SHOP_TEXT.secMerch : "01 / MERCH") + '</span><i class="sv3-sec-line"></i></div>' +
      '<button class="sv3-block" data-act="shop-buy">' +
        '<div class="sv3-grid sv3-merch-grid"><div><h2 class="sv3-block-h">' + esc(SHOP_TEXT.merchTitle) + '</h2><p class="sv3-block-m">' + sub + '</p></div><div aria-hidden="true"></div></div>' +
        '<span class="sv3-go' + (can ? ' on' : '') + '">' + (i.soldOut ? '已售完' : can ? esc(SHOP_TEXT.goMerch) : '即將開賣') + ' <i>→</i></span>' +
        '<div class="sv3-merch-wrap cxp"><img src="' + esc(F.img || i.img || CX_FALLBACK.img) + '" alt="' + esc(F.title || i.name) + '"></div>' +
      '</button>' +
    '</section>';
  }
  /* B362T（CÉON 11/01）：測試版的卡包也接 the-sky-shop（卡包專用收款後端）。它若給的是綠界正式付款頁，先問一次，避免以為是測試卻真的扣款 */
  function cxRealPayOk(form) {
    var u = null; try { u = new URL(form.getAttribute("action") || "", location.href); } catch (e) {}
    if (TKAPI !== "test" || !u || u.hostname !== "payment.ecpay.com.tw") return true;
    try { return window.confirm(sxEN() ? "Note: the card pack uses real ECPay payment and you will really be charged (this is not a test).\nPay now?" : "注意：卡包會走綠界「正式」付款，會真的扣款（不是測試環境）。\n確定要付款嗎？"); } catch (e) { return false; }   /* B565T：英文 */
  }
  function cxOpen() {
    if (lettersVisible()) { cxLoad(); return openLayer("cxl"); }   /* B309T：有兩件以上商品才出現列表 */
    return cxOpenPack();
  }
  function cxOpenPack() {
    var i = cxItem();
    if (!CX.items) { cxLoad(); return toast("即將開賣，敬請期待"); }
    /* B279T：先到 02 商品詳情（還沒開賣／售完也能看內容，只是不能往下買） */
    CX.qty = Math.max(1, Math.min(CX.qty || 1, cxMax()));
    if (!CX.f.email) CX.f.email = myEmail();
    return openLayer("cxd");
    if (i.soldOut) return toast("已售完");
    if (!i.onSale) return toast("即將開賣，敬請期待");
    CX.qty = Math.min(CX.qty || 1, i.maxQty || 10);
    var w = document.getElementById("cx-shop");
    if (!w) { w = document.createElement("div"); w.id = "cx-shop"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "購買周邊"); document.body.appendChild(w); w.addEventListener("click", cxClick); w.addEventListener("input", cxInput); w.addEventListener("change", cxInput); }
    cxRender(); requestAnimationFrame(function () { w.classList.add("in"); });
    if (!CX.f.email) CX.f.email = myEmail();
  }
  var cxReturnRevision = 0, cxResumeSeen = "", cxShownPending = null;
  /* B416T（Codex＋CÉON 11/04）：/shop/status 的 paid:false 只代表「還沒查到付款紀錄」（可能還沒付、綠界通知未到、資料庫慢），不代表取消或失敗。
     所以：未確認的卡包訂單不刪；使用者關掉「尚未確認」後記 dismissedAt，之後打開 App 不再自動跳；SHOP 卡包下方保留「重新確認付款」入口；只有 paid:true 才刪。保留期限沿用 24 小時。 */
  function cxMark(p, patch) { ["sessionStorage", "localStorage"].forEach(function (n) { try { var st = window[n], old = JSON.parse(st.getItem("cx:shop") || "null"); if (old && old.d === p.d && old.at === p.at) st.setItem("cx:shop", JSON.stringify(Object.assign(old, patch))); } catch (e) {} }); }
  function cxClose() { cxReturnRevision++; if (cxShownPending) { cxMark(cxShownPending, { dismissedAt: Date.now() }); cxShownPending = null; }
    if (document.querySelector(".sv3-cx-recheck") ? !cxPending() : !!cxPending()) { try { render(); } catch (e) {} }   /* 入口跟著待查資料出現／消失 */
    document.documentElement.classList.remove("tk-resume"); var w = document.getElementById("cx-shop"); if (!w) return; w.classList.remove("in"); setTimeout(function () { if (w.parentNode && !w.classList.contains("in")) w.innerHTML = ""; }, 260); }
  function cxRemember(p) { ["sessionStorage", "localStorage"].forEach(function (n) { try { window[n].setItem("cx:shop", JSON.stringify(p)); } catch (e) {} }); }
  function cxPending() {
    var all = []; ["sessionStorage", "localStorage"].forEach(function (n) { try { var p = JSON.parse(window[n].getItem("cx:shop") || "null"); if (p && p.d && p.at && Date.now() - p.at < 24 * 3600e3 && Date.now() >= p.at) all.push(p); } catch (e) {} });
    all.sort(function (a, b) { return b.at - a.at; }); return all[0] || null;
  }
  function cxForget(p) { ["sessionStorage", "localStorage"].forEach(function (n) { try { var s = window[n], old = JSON.parse(s.getItem("cx:shop") || "null"); if (old && old.d === p.d && old.at === p.at) s.removeItem("cx:shop"); } catch (e) {} }); }
  function cxPickOK() { return false; }   /* B565T（CÉON 11/14）：卡包一律寄送，沒有現場領取；後台說可以領也不顯示。以前存的「現場領取」自動變回寄送 */
  function cxIsPick() { return false; }
  function cxTotals() { var i = cxItem(), fee = cxIsPick() ? 0 : cxFee(CX.f.country); return { sub: i.price * CX.qty, fee: fee, total: fee === null ? null : i.price * CX.qty + fee }; }
  function cxRender(msg) {
    var w = document.getElementById("cx-shop"); if (!w) return;
    var i = cxItem(), t = cxTotals(), f = CX.f, pick = cxIsPick(), tw = f.country === "TW", max = i.left != null ? Math.min(i.maxQty || 10, i.left) : (i.maxQty || 10);
    var opts = cxCountries().map(function (c) { var f0 = cxFee(c[0]), fee = f0 === 0 ? "免運" : "運費 " + cxNT(f0); return '<option value="' + esc(c[0]) + '"' + (c[0] === f.country ? " selected" : "") + '>' + esc(c[1]) + "・" + fee + "</option>"; }).join("");
    w.innerHTML = '<div class="cxs-back" data-cx="close"></div><div class="cxs-sheet">' +
      '<div class="cxs-hd"><span>購買周邊</span><button type="button" data-cx="close" aria-label="關閉">✕</button></div>' +
      '<div class="cxs-body">' +
        '<div class="cxs-prod"><img src="' + esc(i.img) + '" alt=""><div><b>' + esc(i.short || i.name) + '</b><small>' + esc(i.name) + '</small><em>' + cxNT(i.price) + ' / 包</em></div></div>' +
        '<div class="cxs-sec">數量</div><div class="cxs-qty"><button type="button" data-cx="minus" aria-label="減少"' + (CX.qty <= 1 ? " disabled" : "") + '>−</button><b aria-live="polite">' + CX.qty + '</b><button type="button" data-cx="plus" aria-label="增加"' + (CX.qty >= max ? " disabled" : "") + '>＋</button><small>一次最多 ' + max + ' 包</small></div>' +
        (cxPickOK() ? '<div class="cxs-sec">取貨方式</div><div class="cxs-mth" role="radiogroup" aria-label="取貨方式">' +
          '<button type="button" role="radio" aria-checked="' + !pick + '" class="' + (pick ? "" : "on") + '" data-cx="m-ship"><b>寄送</b><small>' + esc(cxShipInfo().tw) + '・海外 ' + cxNT(((CX.ship.zones || {}).asia || {}).fee) + '</small></button>' +
          '<button type="button" role="radio" aria-checked="' + pick + '" class="' + (pick ? "on" : "") + '" data-cx="m-pick"><b>生日會現場領取</b><small>12/27 當天領・免運</small></button></div>' : '') +
        '<div class="cxs-sec">' + (pick ? "領取人資料" : "寄送資料") + '</div>' +
        (pick ? '' : '<label class="cxs-f"><span>寄送地區</span><select data-cf="country" aria-label="寄送地區">' + opts + '</select></label>') +
        '<label class="cxs-f"><span>' + (pick ? "姓名（現場核對）" : "收件人姓名") + '</span><input data-cf="name" autocomplete="name" maxlength="60" value="' + esc(f.name) + '"></label>' +
        '<label class="cxs-f"><span>手機</span><input data-cf="phone" type="tel" autocomplete="tel" maxlength="30" value="' + esc(f.phone) + '"></label>' +
        (pick ? '' : '<label class="cxs-f"><span>郵遞區號' + (["HK", "MO"].indexOf(f.country) >= 0 ? "（選填）" : "") + '</span><input data-cf="postal" autocomplete="postal-code" maxlength="16" value="' + esc(f.postal) + '"></label>' +
        '<label class="cxs-f"><span>地址</span><textarea data-cf="addr" rows="2" autocomplete="street-address" maxlength="160">' + esc(f.addr) + '</textarea></label>') +
        '<label class="cxs-f"><span>Email（寄訂單確認信）</span><input data-cf="email" type="email" autocomplete="email" autocapitalize="off" maxlength="120" value="' + esc(f.email || "") + '"></label>' +
        '<div class="cxs-sum"><div><span>小計</span><b>' + cxNT(t.sub) + '</b></div><div><span>運費</span><b>' + (t.fee === null ? "—" : t.fee ? cxNT(t.fee) : "免運") + '</b></div><div class="tot"><span>合計</span><b>' + (t.total === null ? "—" : cxNT(t.total)) + '</b></div></div>' +
        '<ul class="cxs-note"><li>' + (pick ? "12/27 CHANCE 生日會當天，到8F A 廳旁長桌報上訂單編號與姓名領取（需本人到場）。" : tw ? "台灣：付款後 7 個工作天內寄出，寄出會再寄信給你追蹤號碼。" : "海外：以中華郵政國際 e 小包寄出，寄出會再寄信給你追蹤號碼。") + '</li><li>收件資料要修改，請來信 heartbeats0693@gmail.com。</li><li>' + REFUND_TX + '</li></ul>' + /* B565T */
        '<p class="cxs-msg" role="alert">' + esc(msg || "") + '</p>' +
      '</div>' +
      '<div class="cxs-foot"><button type="button" class="cxs-cta" data-cx="pay"' + (t.total === null ? " disabled" : "") + '>前往付款 · ' + (t.total === null ? "" : cxNT(t.total)) + '</button></div></div>';
  }
  function cxInput(e) {
    var k = e.target.getAttribute && e.target.getAttribute("data-cf"); if (!k) return;
    CX.f[k] = e.target.value;
    if (k === "country" && e.type === "change") cxRender();
  }
  function cxClick(e) {
    var b = e.target.closest && e.target.closest("[data-cx]"); if (!b) return;
    var a = b.getAttribute("data-cx"), i = cxItem(), max = i.left != null ? Math.min(i.maxQty || 10, i.left) : (i.maxQty || 10);
    if (a === "close") return cxClose();
    if (a === "recheck") return cxReturn();
    if (a === "minus") { CX.qty = Math.max(1, CX.qty - 1); return cxRender(); }
    if (a === "plus") { CX.qty = Math.min(max, CX.qty + 1); return cxRender(); }
    if (a === "m-ship") { CX.f.method = "ship"; return cxRender(); }
    if (a === "m-pick") { CX.f.method = "pickup"; return cxRender(); }
    if (a === "pay") return cxPay(b);
  }
  function cxPay(btn) {
    var f = CX.f, i = cxItem(), email = String(f.email || "").trim().toLowerCase();
    var pick = cxIsPick();
    if (!f.name || !f.phone || (!pick && !f.addr)) return cxRender(pick ? "請填姓名和手機" : "請填完整收件人、手機、地址");
    if (String(f.phone).replace(/[^0-9]/g, "").length < 8) return cxRender("手機號碼看起來不完整");
    if (!pick && !f.postal && ["HK", "MO"].indexOf(f.country) < 0) return cxRender("請填郵遞區號");   /* B565T：台灣也要填 */
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return cxRender("請輸入正確的 email");
    lsSet(K.email, email);
    btn.disabled = true; btn.textContent = "處理中…";
    var fail = function (m) { cxRender(m); };
    fetch(SHOP_API + "/shop/draft", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ key: i.key, qty: CX.qty, email: email, ship: pick ? { method: "pickup", name: f.name, phone: f.phone } : { method: "ship", country: f.country, name: f.name, phone: f.phone, postal: f.postal, addr: f.addr } }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) return fail((j && j.message) || "無法建立訂單，請稍後再試");
        try { sessionStorage.setItem("cx:shop", JSON.stringify({ d: j.draftId, email: email, at: Date.now() })); } catch (e) {}
        var back = (location.pathname || "/").replace(/^\//, "").slice(0, 40);
        return fetch(SHOP_API + "/ecpay/create", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ productKey: j.productKey, email: email, back: back, name: f.name, lang: window.SKY_LANG === "en" ? "en" : "" }) })
          .then(function (r) { return r.text(); }).then(function (html) {
            var doc = new DOMParser().parseFromString(html, "text/html"), form = doc.querySelector("form");
            if (!form) { try { var jj = JSON.parse(html); if (jj && jj.message) return fail(jj.message); } catch (e) {} throw 0; }
            if (!cxRealPayOk(form)) return fail("已取消，沒有付款。");
            var fm = document.importNode(form, true); fm.style.display = "none"; document.body.appendChild(fm); fm.submit();
          });
      }).catch(function () { fail("連不上伺服器，請稍後再試"); });
  }
  /* ════════ B279T：02 商品詳情／03 確認結帳 ════════ */
  /* ════ B309T：周邊列表（卡包＋寫給 Chance 的信）════ */
  var LT_ENV = '<svg viewBox="20 130 280 190" aria-hidden="true"><defs><linearGradient id="cxl-rose" x2=".8" y2="1"><stop stop-color="#ebc4cb"/><stop offset=".5" stop-color="#dbacb8"/><stop offset="1" stop-color="#bf8b9b"/></linearGradient><linearGradient id="cxl-flap" x2="0" y2="1"><stop stop-color="#f4dce0"/><stop offset="1" stop-color="#d4a7b4"/></linearGradient><linearGradient id="cxl-gold"><stop stop-color="#a87d57"/><stop offset=".46" stop-color="#f1dba8"/><stop offset="1" stop-color="#be9768"/></linearGradient></defs><rect x="30" y="145" width="260" height="158" rx="7" fill="#b98192" stroke="#d4aa97"/><path d="M30 151L160 226L290 151V295Q290 303 282 303H38Q30 303 30 295Z" fill="url(#cxl-rose)" stroke="#d5b497"/><path d="M32 299L126 218M288 299L194 218" fill="none" stroke="#ac7280" opacity=".6"/><path d="M31 147H289L171 237Q160 246 149 237Z" fill="url(#cxl-flap)" stroke="#ddbbb1" stroke-width=".8"/><circle cx="160" cy="235" r="21" fill="url(#cxl-gold)" stroke="#f9e6b8"/><path transform="translate(160 235) scale(.6)" d="M0 -18Q2 -2 16 0Q2 2 0 18Q-2 2 -16 0Q-2 -2 0 -18Z" fill="#fff4da"/></svg>';
  function cxListHTML() {
    var i = cxItem(), can = cxCanBuy(i);
    var packLine = i.soldOut ? '已售完' : can ? cxNT(i.price) + ' <small>· ' + esc(cxShipInfo().tw) + '</small>' : '<small>敬請期待</small>';
    return '<div class="cx9 cxl">' + cx9Bar("購買周邊") +
      '<h2 class="cxl-h">購買周邊</h2><p class="cxl-s">CHANCE 官方周邊，數量有限。</p>' +
      '<button type="button" class="cxl-item cxl-letter" data-act="cxl-letters"><span class="cxl-txt"><span class="cxl-tag">每月限量 · 數位</span>' +
        '<span class="cxl-nm">寫給 Chance 的信</span><span class="cxl-mt">每月只收' + (LETTERS_CFG.quota === 20 ? "二十" : " " + LETTERS_CFG.quota + " ") + '封，月底前親自讀完。</span>' +
        '<span class="cxl-pr">NT$' + LETTERS_CFG.price + ' <small>／封</small></span>' +
        (!LETTERS_CFG.on ? '<span class="cxl-demo"><b>DEMO</b>尚未開放 · 預覽中</span>' : LETTERS_CFG.demo ? '<span class="cxl-demo"><b>DEMO</b>模擬付款 · 不會收費</span>' : '') +
        '<span class="cxl-go">寫一封信 <i>→</i></span></span><span class="cxl-pic cxl-env">' + LT_ENV + '</span></button>' +
      '<button type="button" class="cxl-item" data-act="cxl-pack"><span class="cxl-txt"><span class="cxl-nm">' + esc(i.short || i.name) + '</span>' +
        '<span class="cxl-mt">' + esc(String(i.name || "").replace(i.short || "\u0000", "").trim() || "CHANCE 官方卡包") + '</span>' +
        '<span class="cxl-pr">' + packLine + '</span><span class="cxl-go">' + (i.soldOut ? '已售完' : can ? '立即購買' : '查看內容') + ' <i>→</i></span></span>' +
        '<span class="cxl-pic"><img src="' + esc(i.img || CX_FALLBACK.img) + '" alt=""></span></button>' +
    '</div>';
  }
  function lettersHTML() {
    var src = LETTERS_CFG.src + (LETTERS_CFG.demo ? "" : "&real=1&api=" + encodeURIComponent(C.api) + "&sk=" + encodeURIComponent(K.sess) + (S.dcGo ? "&go=" + S.dcGo : ""));
    S.dcGo = null;   // B501T：真的收信
    return '<div class="dcl"><iframe class="dcl-f" src="' + esc(src) + '" title="寫給 Chance 的信" allow="clipboard-write"></iframe></div>';
  }
  window.addEventListener("message", function (e) {   /* 信的流程按「返回」→ 回到上一頁（從 SHOP 進來就回 SHOP，從周邊列表進來就回列表） */
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.dc === "login") {   // B501T：信箋要寄出前先登入（用 App 同一個帳號）
      sheet('<h3>登入後才能寄出</h3>' + loginPartHTML("登入") + '<button class="tk-btn g" data-sact="close">取消</button>');
      bindLogin2(function () { closeSheet(); loadMine(true); var f = document.querySelector(".dcl-f"); try { if (f && f.contentWindow) f.contentWindow.postMessage({ dc: "session" }, location.origin); } catch (er) {} });
      return;
    }
    if (e.data.dc !== "close") return;
    if (S.layers[S.layers.length - 1] === "dcl") back();
  });
  function cx9Bar(t) {
    return '<div class="cx9-bar"><button type="button" class="cx9-back tk-back" data-act="back" aria-label="返回"><span class="chev" aria-hidden="true">‹</span>返回</button><h1 class="cx9-t">' + esc(t) + '</h1><img class="cx9-logo" src="' + esc(SHOP_TEXT.assets.logo) + '" alt=""></div>';
  }
  function cx9DetailHTML() {
    var i = cxItem(), si = cxShipInfo(), can = cxCanBuy(i), max = cxMax();
    var rest = String(i.name || "").indexOf(i.short || "\u0000") === 0 ? String(i.name).slice(String(i.short).length).trim() : "";
    var li = function (s) { return "<li>" + s + "</li>"; };
    return '<div class="cx9 cx9-d">' + cx9Bar("商品詳情") +
      '<div class="cx9-hero"><img src="' + esc(i.img || CX_FALLBACK.img) + '" alt="' + esc(i.name) + '"></div>' +
      '<div class="cx9-eb">CHANCE COLLECTION / VOL.01</div>' +
      '<h2 class="cx9-name">' + esc(i.short || i.name) + '</h2>' + (rest ? '<p class="cx9-sub">' + esc(rest) + '</p>' : '') +
      '<p class="cx9-price">' + cxNT(i.price) + '<small> / 包</small></p>' +
      '<ul class="cx9-ship">' + (si.tw ? li('<span class="ic" aria-hidden="true">' + IC_TRUCK + '</span>' + esc(si.tw)) : '') + (si.over ? li('<span class="ic" aria-hidden="true">' + IC_GLOBE + '</span>' + esc(si.over)) : '') + (si.pick ? li('<span class="ic" aria-hidden="true">' + IC_GIFT + '</span>' + esc(si.pick)) : '') + '</ul>' +   // B383T：emoji 換成線條金色圖示（跟付款底板的金卡同一套）
      // B377T（CÉON 11/02）：三個摺疊合成一塊直接看得到的說明，不用點；卡包在別處賣過，不另外解釋商品
      '<div class="cx9-info">' +
        (sxEN() ? (si.tw ? '<p><b>' + esc(sxTr(si.tw)) + '</b> · Ships within 7 business days of payment. We’ll email you the tracking number.</p>' : '') +
        (si.over ? '<p><b>International</b> · ' + esc(sxTr(si.over)) + ', Chunghwa Post international ePacket with tracking.</p>' : '') +
        (si.pick ? '<p><b>Event pickup</b> · Free. Pick up at the long table beside Hall A (8F) on Dec 27 with your order number and name (in person).</p>' : '') +
        '<p>Up to ' + max + ' packs per order. To change delivery details, email heartbeats0693@gmail.com. For refunds, please email heartbeats0693@gmail.com.</p>'
      : (si.tw ? '<p><b>' + esc(si.tw) + '</b>・付款後 7 個工作天內寄出，寄出會再寄信給你追蹤號碼。</p>' : '') +
        (si.over ? '<p><b>海外</b>・' + esc(si.over) + '，中華郵政國際 e 小包，附追蹤號碼。</p>' : '') +
        (si.pick ? '<p><b>現場領取</b>・' + esc(si.pick) + '，12/27 生日會當天到8F A 廳旁長桌報訂單編號與姓名（需本人到場）。</p>' : '') +
        '<p>每筆訂單最多 ' + max + ' 包。收件資料要修改，請來信 heartbeats0693@gmail.com。' + REFUND_TX + '</p>') /* B565T */ +
        '<p><button type="button" class="cx9-ln" data-open-terms="terms">購買須知</button>　<button type="button" class="cx9-ln" data-open-terms="privacy">隱私權政策</button></p></div>' +
      '<div class="cx9-foot"><button type="button" class="cx9-cta" data-act="cxd-go"' + (can ? '' : ' disabled') + '>' + (i.soldOut ? (sxEN() ? 'Sold out' : '已售完') : !can ? (sxEN() ? 'Coming soon' : '即將開賣') : (sxEN() ? 'Buy now · ' : '立即購買 · ') + cxNT(i.price)) + '</button></div>' +
    '</div>';
  }
  var cx9FE = {};   // B377T：畫表單前設好「哪一欄錯、錯什麼」，錯誤訊息直接貼在那一欄下面；B382T：改成 {欄位: 訊息}，按付款時一次標出所有錯的欄位
  var CX9_REQ = { "pk-name": 1, "pk-phone": 1, name: 1, phone: 1, addr: 1, email: 1 };   // B399T：一定要填的欄位（郵遞區號依地區，畫面上已寫「選填／必填」）
  function cx9Row(k, label, input) { var e = cx9FE[k] || ""; return '<label class="cx9-row' + (e ? ' bad' : '') + '" data-row="' + k + '"><span>' + label + '</span>' + input + (e ? '<small class="cx9-fe" id="cx9fe-' + k + '" role="alert">' + esc(e) + '</small>' : '') + '</label>'; }
  function cx9CheckoutHTML() {
    var i = cxItem(), t = cxTotals(), f = CX.f, pick = cxIsPick(), tw = f.country === "TW", max = cxMax(), busy = !!CX.busy;
    CX.qty = Math.max(1, Math.min(CX.qty || 1, max));
    t = cxTotals();
    var opts = cxCountries().map(function (c) { var f0 = cxFee(c[0]), fee = f0 === 0 ? "免運" : "運費 " + cxNT(f0 || 0); return '<option value="' + esc(c[0]) + '"' + (c[0] === f.country ? " selected" : "") + '>' + esc(c[1]) + "・" + fee + "</option>"; }).join("");
    var inv = CX.bad || {};
    var A = function (k) { return (inv[k] ? ' aria-invalid="true" aria-describedby="cx9fe-' + k + '"' : '') + (CX9_REQ[k] ? ' aria-required="true"' : '') + (busy ? ' disabled' : ''); };   /* B399T：錯誤說明綁欄位、必填標給旁白 */   /* 送出處理中：欄位鎖住，返回可取消 */
    var si = cxShipInfo(); cx9FE = CX.bad || {}; var en9 = sxEN();
    var ctaTxt = busy ? "處理中…" : CX.retry ? "重新開啟付款頁" : "前往付款 · " + (t.total === null ? "" : cxNT(t.total));
    return '<div class="cx9 cx9-c">' + cx9Bar("確認訂單") + (CX.note ? '<p class="cx9-backnote" role="status">' + esc(CX.note) + '</p>' : '') +
      '<div class="cx9-sum1"><img src="' + esc(i.img || CX_FALLBACK.img) + '" alt=""><div class="cx9-sum1-t"><b>' + esc(i.short || i.name) + '</b><span>' + cxNT(i.price) + ' / 包</span></div></div>' +
        '<div class="cx9-qtyrow"><span>數量</span><div class="cx9-qty"><button type="button" data-cx="minus" aria-label="減少一包"' + (CX.qty <= 1 || busy ? " disabled" : "") + '>−</button><output aria-live="polite" aria-label="數量">' + CX.qty + '</output><button type="button" data-cx="plus" aria-label="增加一包"' + (CX.qty >= max || busy ? " disabled" : "") + '>＋</button></div>' +
        '<small>一次最多 ' + max + ' 包</small></div>' +
      (cxPickOK() ? '<h3 class="cx9-h3">取貨方式</h3><div class="cx9-mth" role="radiogroup" aria-label="取貨方式">' +
        '<button type="button" role="radio" aria-checked="' + !pick + '" class="' + (pick ? "" : "on") + '" data-cx="m-ship"' + (busy ? " disabled" : "") + '><i aria-hidden="true"></i><span><b>寄送</b><small>' + (si.tw || "") + (si.over ? (si.tw ? "・" : "") + esc(si.over.replace("海外運費 ", "海外 ")) : "") + '</small></span></button>' +
        '<button type="button" role="radio" aria-checked="' + pick + '" class="' + (pick ? "on" : "") + '" data-cx="m-pick"' + (busy ? " disabled" : "") + '><i aria-hidden="true"></i><span><b>現場領取</b><small>12/27 生日會・免運</small></span></button></div>' : '') +
      '<div class="cx9-total"><div><span>商品小計</span><b>' + cxNT(t.sub) + '</b></div><div><span>運費</span><b>' + (t.fee === null ? "—" : t.fee ? cxNT(t.fee) : "免運") + '</b></div><div class="tot"><span>合計</span><b>' + (t.total === null ? "—" : cxNT(t.total)) + '</b></div></div>' +   // B381T：合計卡搬到商品／取貨方式下方，跟周邊購買頁一致
      '<div class="cx9-hold cx9-hold-b">' + (pick ? "12/27 生日會當天・8F A 廳旁長桌領取・免運" : tw ? "付款後 7 個工作天內寄出・" + cxShipInfo().tw : "海外 e 小包寄出・附追蹤號碼") + '<button type="button" class="cx9-hold-ln" data-cx="terms">・購買須知</button></div>' +   // B396T：從付款列搬到合計下面，付款列只留按鈕
      '<h3 class="cx9-h3">' + (pick ? "領取人資料" : "寄送資料") + (CX.pre ? '<small class="cx9-pre">已帶入你之前填過的資料，可以改</small>' : '') + '</h3><div class="cx9-form">' +
        (pick ? '' : cx9Row("country", "寄送地區", '<select data-cf="country"' + A("country") + '>' + opts + '</select>')) +
        cx9Row("name", pick ? "姓名" : "收件人姓名", '<input data-cf="name" autocomplete="name" maxlength="60" placeholder="' + (pick ? "現場核對用" : "請輸入收件人姓名") + '" value="' + esc(f.name) + '"' + A("name") + '>') +
        cx9Row("phone", "手機", '<input data-cf="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" placeholder="請輸入手機號碼" value="' + esc(f.phone) + '"' + A("phone") + '>') +
        (pick ? '' : cx9Row("postal", "郵遞區號", '<input data-cf="postal" autocomplete="postal-code" maxlength="16" placeholder="' + (["HK", "MO"].indexOf(f.country) >= 0 ? "選填" : "必填") + '" value="' + esc(f.postal) + '"' + A("postal") + '>') + /* B565T：台灣也必填 */
          cx9Row("addr", "地址", '<textarea data-cf="addr" rows="2" autocomplete="street-address" maxlength="160" placeholder="請輸入詳細地址"' + A("addr") + '>' + esc(f.addr) + '</textarea>')) +
        cx9Row("email", "Email", '<input data-cf="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="訂單確認信會寄到這裡" value="' + esc(f.email || "") + '"' + A("email") + '>') +
      '</div>' +
      '<p class="cx9-err" role="alert"' + (CX.err ? '' : ' hidden') + '>' + esc(CX.err || "") + '</p>' +
      '<ul class="cx9-note"><li>' + (pick ? "12/27 CHANCE 生日會當天，到8F A 廳旁長桌報上訂單編號與姓名領取（需本人到場）。" : tw ? "台灣：付款後 7 個工作天內寄出，寄出會再寄信給你追蹤號碼。" : "海外：以中華郵政國際 e 小包寄出，寄出會再寄信給你追蹤號碼。") + '</li><li>收件資料要修改，請來信 heartbeats0693@gmail.com。</li><li>' + REFUND_TX + '</li></ul>' + /* B565T */
      '<details class="cx9-acc"><summary>購買須知</summary><div class="cx9-acc-b">' + cx9TermsHTML(pick, tw, max, en9) + '</div></details>' +   // B382T：跟周邊購買頁同一列「購買須知 ›」
      '<div class="cx9-st" role="status"' + (CX.st ? '' : ' hidden') + '>' + (CX.st || "") + '</div>' +
      '<div class="cx9-foot"><button type="button" class="cx9-cta' + pmCls(busy, CX.busyAt, CX.failAt) + '" data-cx="pay"' + (t.total === null || busy ? " disabled" : "") + (busy ? ' aria-busy="true"' : '') + '>' + pmInner(busy, ctaTxt) + '</button></div>' +
    '</div>';
  }
  function cx9TermsHTML(pick, tw, max, en) {   // B382T：卡包結帳頁的「購買須知」摺疊：只放商品頁已經寫過的事實（每筆上限、寄送／領取），完整條款開 App 的《購買須知》《隱私權政策》
    return '<p>' + (en ? "Up to " + max + " packs per order." : "每筆訂單最多 " + max + " 包。") + '</p><p>' + (pick ? "12/27 CHANCE 生日會當天，到8F A 廳旁長桌報上訂單編號與姓名領取（需本人到場）。" : tw ? "台灣：付款後 7 個工作天內寄出，寄出會再寄信給你追蹤號碼。" : "海外：以中華郵政國際 e 小包寄出，寄出會再寄信給你追蹤號碼。") + '</p>' +
      '<p>購買、退換貨與個資處理，依《購買須知》與《隱私權政策》。</p>' +
      '<p><button type="button" class="cx9-ln" data-open-terms="terms">完整《購買須知》</button>　<button type="button" class="cx9-ln" data-open-terms="privacy">《隱私權政策》</button></p>';
  }
  function cx9Paint() { var el = layerEl("cxc"); if (el) { var sc = el.scrollTop, fa = fxSnap(el); el.innerHTML = cx9CheckoutHTML(); el.scrollTop = sc; fxAfter(el, fa); } }
  /* B461T（CÉON 11/08，參考 emil skills）：周邊結帳重畫後，只對真的變了的地方給一點動態：合計換數字（0.18 秒）、組合提示出現、切到寄送時多出的欄位（0.22 秒） */
  function fxSnap(el) { if (!el) return null; var t = el.querySelector(".cx9-total .tot b"); return { tot: t ? t.textContent : null, set: !!el.querySelector(".mx-set"), n: el.querySelectorAll(".cx9-form input, .cx9-form select").length }; }
  function fxAfter(el, a) { if (!el || !a) return; var b = fxSnap(el), add = function (x) { if (x) x.classList.add(x.matches(".cx9-total .tot b") ? "fx-bump" : "fx-in"); };
    if (a.tot != null && b.tot != null && a.tot !== b.tot) add(el.querySelector(".cx9-total .tot b"));
    if (!a.set && b.set) add(el.querySelector(".mx-set"));
    if (b.n > a.n && a.n >= 0) add(el.querySelector(".cx9-form")); }
  function cx9Input(e) {
    var k = e.target.getAttribute && e.target.getAttribute("data-cf"); if (!k) return;
    CX.f[k] = e.target.value;
    if (/^(name|phone|postal|addr|country)$/.test(k)) { var pt2 = {}; pt2[k] = e.target.value; meSet(pt2); }   // B387T
    if (CX.bad && CX.bad[k]) { delete CX.bad[k]; e.target.removeAttribute("aria-invalid"); cx9RowOK(e.target); }   // B382T：這一欄開始改就把紅框和說明拿掉，其他欄的還留著
    if (k === "country" && e.type === "change") { CX.err = ""; cx9Paint(); }
  }
  function cx9Click(e) {
    var b = e.target.closest && e.target.closest("[data-cx]"); if (!b || b.disabled) return;
    var a = b.getAttribute("data-cx"), max = cxMax();
    if (a === "minus") { CX.qty = Math.max(1, CX.qty - 1); return cx9Paint(); }
    if (a === "plus") { CX.qty = Math.min(max, CX.qty + 1); return cx9Paint(); }
    if (a === "m-ship" || a === "m-pick") { var was2 = CX.f.method; CX.f.method = a === "m-ship" ? "ship" : "pickup"; CX.err = ""; CX.bad = null; cx9Paint(); if (was2 !== CX.f.method) { hap(8); var L6 = layerEl("cxc"); dotPop(L6 && L6.querySelector(".cx9-mth .on > i")); } return; }   // B385T：圓點彈一下
    if (a === "terms") return cx9OpenAcc(layerEl("cxc"));   // B383T：提示列尾端「購買須知」→ 展開下方摺疊並捲過去
    if (a === "pay") return cx9Pay();
  }
  function cx9OpenAcc(el) { var d = el && el.querySelector("details.cx9-acc"); if (!d) return; d.open = true; try { d.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (x) {} }   // B383T：黏底提示列的「購買須知」：打開既有的摺疊、捲到它（不另開窗）
  function cx9RowOK(input) { var r = input && input.closest && input.closest(".cx9-row"); if (!r) return; r.classList.remove("bad"); var fe = r.querySelector(".cx9-fe"); if (fe) fe.remove(); }   // B382T：不重畫整頁（會掉焦點），只拿掉這一欄的錯誤
  function cx9Fail(msg, field) {   // B382T：msg 可以是 {欄位: 訊息}（一次標出所有錯的欄位，捲到第一欄）；字串＋欄位名＝只標那一欄；字串沒欄位＝整頁訊息
    var bad = msg && typeof msg === "object" ? msg : null; if (!bad && field) { bad = {}; bad[field] = msg; }
    CX.err = bad ? "" : msg; CX.bad = bad; cx9Paint();
    var el = layerEl("cxc"); if (!el) return;
    var first = bad ? Object.keys(bad)[0] : "";
    var t = first ? el.querySelector('[data-cf="' + first + '"]') : el.querySelector(".cx9-err");
    try { (t || el.querySelector(".cx9-err")).scrollIntoView({ block: bad && Object.keys(bad).length > 1 ? "start" : "center", behavior: "smooth" }); } catch (x) {}   // B383T：多欄同時錯→第一欄靠上，後面的錯誤說明不被黏底列遮住
    if (t && t.focus) setTimeout(function () { try { t.focus({ preventScroll: true }); } catch (x) {} }, 350);   // B399T：跟購票一樣，捲完直接點進第一個沒填的欄位
  }
  /* 付款：跟專輯結帳頁 B278T 同一套規則——每次送出一個編號；返回、逾時、從綠界回來都作廢；晚到的回應不送出；
     任何失敗都不自動重送（後端可能已建立草稿／待付款訂單），只有使用者按「重新開啟付款頁」才再送一次 */
  function cx9Live(att) { var el = layerEl("cxc"); return CX.att === att && !!el && S.layers[S.layers.length - 1] === "cxc"; }
  function cx9Pay(skip) {
    if (CX.busy) return;
    var f = CX.f, i = cxItem(), email = String(f.email || "").trim().toLowerCase(), pick = cxIsPick();
    CX.st = "";
    var bad = {};   // B382T：一次檢查完所有欄位（照表單順序），全部紅框＋欄下說明，再捲到第一個錯的（原本只標第一個）
    if (cxTotals().total === null) bad.country = "請選擇寄送地區";
    if (!f.name) bad.name = pick ? "請填姓名（現場核對用）" : "請填收件人姓名";
    if (!f.phone) bad.phone = "請填手機"; else if (String(f.phone).replace(/[^0-9]/g, "").length < 8) bad.phone = "手機號碼看起來不完整";
    if (!pick && !f.postal && ["HK", "MO"].indexOf(f.country) < 0) bad.postal = "請填郵遞區號";   /* B565T（CÉON 11/14）：台灣也必填，跟周邊表單一樣 */
    if (!pick && !f.addr) bad.addr = "請填地址";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad.email = "請輸入正確的 Email";
    if (Object.keys(bad).length) return cx9Fail(bad);
    CX.err = ""; CX.bad = null;
    /* B518T（C1）：10 分鐘內去過綠界的上一筆，建新的一筆之前先問一次付了沒（最多等 3 秒）；付了就走購買成功，不再付第二次 */
    var pv = skip === true ? null : cxPending();
    if (pv && pv.launched && pv.d && Date.now() - pv.at < 10 * 60e3) {
      var att0 = (CX.att = (CX.att || 0) + 1); CX.busy = true; CX.busyAt = Date.now(); cx9Paint(); hap(8);
      return cxStatus(pv.d, 3000).then(function (j) {
        if (!cx9Live(att0)) return;   // 已經離開這頁
        CX.busy = false;
        if (j && j.paid === true) { CX.note = ""; cx9Paint(); toast(sxTr(PREV_PAID_TX)); return cxPaidGo(); }
        cx9Pay(true);
      });
    }
    CX.note = ""; CX.backTok = null;   // 提示留到再按付款為止；新的一筆開始，舊的背景確認停掉
    lsSet(K.email, email);
    /* 送出那一刻把這筆訂單的所有輸入凍結成一份；兩段請求都只用這一份（等待中改欄位不會混進這筆） */
    var snap = JSON.parse(JSON.stringify({ key: i.key, qty: CX.qty, email: email, name: f.name,
      ship: pick ? { method: "pickup", name: f.name, phone: f.phone } : { method: "ship", country: f.country, name: f.name, phone: f.phone, postal: f.postal, addr: f.addr } }));
    var att = (CX.att = (CX.att || 0) + 1), shopPending = null;
    CX.busy = true; CX.busyAt = skip === true && CX.busyAt ? CX.busyAt : Date.now(); cx9Paint(); if (skip !== true) hap(8);   // B385T
    var ac = window.AbortController ? new AbortController() : null, over = false;
    var dead = function () { return over || !cx9Live(att); };
    var fail = function (kind, msg) {
      if (CX.att !== att) return;
      CX.att++; CX.busy = false; CX.failAt = Date.now(); hap([30, 30, 30]);
      if (kind === "http") { CX.retry = false; CX.st = '<p class="t">' + (msg === "已取消，沒有付款。" ? "沒有付款" : "暫時無法前往付款") + '</p><p>' + esc(msg || "請稍後再試。") + '</p>'; }
      else { CX.retry = true; CX.st = '<p class="t">付款頁未能開啟</p><p>請確認網路後再試。若已完成付款，請查看信箱，避免再次付款。</p>'; }
      cx9Paint(); var el = layerEl("cxc"), s = el && el.querySelector(".cx9-st"); try { if (s) s.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) {}
    };
    var tmo = setTimeout(function () { over = true; try { if (ac) ac.abort(); } catch (x) {} fail("net"); }, 15000);
    var sig = ac ? ac.signal : undefined;
    var body = { key: snap.key, qty: snap.qty, email: snap.email, ship: snap.ship };
    fetch(SHOP_API + "/shop/draft", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body), signal: sig })
      .then(function (r) {
        if (dead()) throw { gone: 1 };
        return r.json().catch(function () { return null; }).then(function (j) {
          if (dead()) throw { gone: 1 };
          if (r.ok && j && j.ok && j.productKey) return j;   /* 只有 HTTP 2xx 而且 ok 才算建立成功 */
          if (j && j.error === "postal") throw { field: "postal", msg: j.message || "請填郵遞區號" };   /* B565T（卡包後台 s9）：郵遞區號 → 標在欄位下面 */
          if (j && j.error === "no_pickup") { CX.f.method = "ship"; throw { http: 1, msg: j.message || "卡包只提供寄送，請填寫寄送資料。" }; }   /* B565T：卡包沒有現場領取 */
          if (r.status >= 400 && r.status < 500 && j && j.message) throw { http: 1, msg: j.message };
          if (r.ok && j && j.ok === false && j.message) throw { http: 1, msg: j.message };
          throw { net: 1 };
        });
      }).then(function (j) {
        if (dead()) throw { gone: 1 };
        shopPending = { d: j.draftId, email: snap.email, at: Date.now(), launched: true, nm: i.short || i.name || "", img: i.img || "", qty: snap.qty, how: pick ? "pickup" : (snap.ship.country === "TW" ? "tw" : "intl"), amt: cxTotals().total || 0 };   // B419T：成功摘要要用；只記商品、數量、金額、領取方式，不記地址電話
        var back = (location.pathname || "/").replace(/^\//, "").slice(0, 40);
        return fetch(SHOP_API + "/ecpay/create", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ productKey: j.productKey, email: snap.email, back: back, name: snap.name, lang: window.SKY_LANG === "en" ? "en" : "" }), signal: sig })
          .then(function (r) { if (dead()) throw { gone: 1 }; return r.text().then(function (html) { return { r: r, html: html }; }); });
      }).then(function (o) {
        if (dead()) throw { gone: 1 };
        if (!o.r.ok) {   /* 開綠界那一步不是 2xx：就算內容裡有表單也不送出 */
          var je = null; try { je = JSON.parse(o.html); } catch (e) {}
          if (o.r.status === 409 && je && je.error === "prev_paid") throw { prev: 1, msg: je.message, d: je.draftId };   /* B519T：卡包後台（s6 起）說「剛剛那筆其實付成功了」→ 不再付，直接去購買成功 */
          if (o.r.status >= 400 && o.r.status < 500 && je && je.message) throw { http: 1, msg: je.message };
          throw { net: 1 };
        }
        var doc = new DOMParser().parseFromString(o.html, "text/html"), form = doc.querySelector("form");
        if (!form) { var jj = null; try { jj = JSON.parse(o.html); } catch (e) {} if (jj && jj.message) throw { http: 1, msg: jj.message }; throw { net: 1 }; }
        clearTimeout(tmo);
        if (!cxRealPayOk(form)) throw { http: 1, msg: "已取消，沒有付款。" };
        var fm = document.importNode(form, true); fm.style.display = "none"; document.body.appendChild(fm);
        var pb = layerEl("cxc"); pmGo(pb && pb.querySelector('[data-cx="pay"]'), function () { if (shopPending && shopPending.d) cxRemember(shopPending); BOOT_QS = ""; fm.submit(); });   /* B473T：同買票 */
      }).catch(function (er) {
        clearTimeout(tmo);
        if (dead() || (er && er.gone)) return;
        if (er && er.field) { if (CX.att === att) { CX.att++; CX.busy = false; CX.failAt = Date.now(); } return cx9Fail(er.msg, er.field); }   /* B565T */
        if (er && er.prev) { CX.busy = false; if (er.d && shopPending) { shopPending.d = er.d; shopPending.launched = true; cxRemember(shopPending); } try { toast(er.msg || "你剛剛那筆已經付款成功，不用再付一次。"); } catch (e2) {} try { cx9Paint(); } catch (e3) {} cxPaidGo(); return; }   /* B519T */
        fail(er && er.http ? "http" : "net", er && er.msg);
      });
  }
  /* B515T：從綠界按上一頁回來，也通知寫信的畫面（裡面那層）重新確認付款 */
  window.addEventListener("pageshow", function (e) { if (!e.persisted) return; var f = document.querySelector(".dcl-f"); try { if (f && f.contentWindow) f.contentWindow.postMessage({ dc: "payback" }, location.origin); } catch (er) {} });
  /* B535T（CÉON 11/13：寫信預覽頁從綠界回來、關掉付款視窗後，所有按鈕按不動）：iPhone Safari 的已知問題（WebKit 134596／197613）——
     iframe 裡的頁面被還原或程式捲動後，點擊位置會跟畫面對不上。回到 App、信件 iframe 裡關掉視窗時，讓 iframe 重新量一次大小（不捲動），點擊位置就會對回來 */
  function dcRefit() { var f = document.querySelector(".dcl-f"); if (!f) return; f.style.height = "calc(100% - 1px)"; requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.height = ""; }); }); }
  window.addEventListener("pageshow", function (e) { if (e.persisted) setTimeout(dcRefit, 350); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") setTimeout(dcRefit, 350); });
  window.addEventListener("message", function (e) { if (e.origin === location.origin && e.data && e.data.dc === "refit") dcRefit(); });
  /* 從綠界按上一頁回來（bfcache）：這次付款嘗試作廢、按鈕恢復，資料不清 */
  window.addEventListener("pageshow", function (e) { if (!e.persisted) return; CX.att = (CX.att || 0) + 1; if (CX.busy) { CX.busy = false; CX.retry = true; } cx9Paint(); });
  /* B518T（付款檢查 11/12，卡包 C1／C2／C3／C6；卡包後台不動，只改這裡）：
     查卡包付款狀態一律有逾時（ms 內沒回＝查不到，回 null）；重新載入後回到確認訂單頁，把記得的資料帶回表單 */
  function cxStatus(d, ms) {
    var ac = window.AbortController ? new AbortController() : null;
    return new Promise(function (res) {
      var t = setTimeout(function () { try { if (ac) ac.abort(); } catch (e) {} res(null); }, ms || 6000);
      fetch(SHOP_API + "/shop/status?d=" + encodeURIComponent(d) + "&q=1", { cache: "no-store", signal: ac ? ac.signal : undefined })   /* B519T：q=1＝人已經回來了，請卡包後台（s6 起）沒紀錄就直接問綠界；舊後台會忽略 */.then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (j) { clearTimeout(t); res(j); });
    });
  }
  function cxPrefill(p) {   // 跟「立即購買」同一套：帶入別頁填過的姓名、手機、地址；數量、取貨方式、Email 用這筆訂單記的
    if (meFill(CX.f, { name: "name", phone: "phone", postal: "postal", addr: "addr" }) > 0) CX.pre = true;
    var mc = meGet().country; if (mc && cxCountries().some(function (c) { return c[0] === mc; })) CX.f.country = mc; CX.pre0 = 1;
    if (!CX.f.email) CX.f.email = p.email || myEmail();
    if (Number(p.qty) > 0) CX.qty = Number(p.qty);
    if (p.how) CX.f.method = "ship";   /* B565T：卡包只寄送 */
  }
  var CX_NOTE = "還沒查到這筆的付款紀錄。如果你已經付款，這裡會自己跳到購買成功，請不要再付一次；如果還沒付款，再按一次前往付款就可以。";
  var CX_BACK_MS = 80000;   // 卡包自己的背景確認時間（綠界通知晚到也接得住）；__cxBackMs 只給測試縮短
  function cxBackMs() { return window.__cxBackMs > 0 ? window.__cxBackMs : CX_BACK_MS; }
  function cxPaidGo() { CX.backTok = null; CX.note = ""; cxWaitPaid = true; cxReturn(true); cxWaitPaid = false; }   // 查到已付款 → 走原本的確認＋購買成功
  /* Return only celebrates after the shop backend confirms this specific draft was paid. */
  function cxReturn(sure) {
    var p0 = cxPending();
    if (!sure && p0 && p0.d) {   // B465T：先不出「確認付款中」，背景問一次；沒付就直接回確認訂單頁
      var tag = cxSilent = {}, hadCxc = S.layers.indexOf("cxc") >= 0;
      return cxStatus(p0.d, 6000).then(function (j) {   // B518T（C6）：6 秒沒回就當查不到
        if (cxSilent !== tag) return; cxSilent = null;
        if (j && j.paid === false) return cxBackUnpaid(p0, hadCxc && S.layers.indexOf("cxc") < 0);   /* B550T：問的時候人在結帳頁、答案回來時他已經自己返回 → 不把他拉回去 */
        cxReturn(true);
      });
    }
    var p = cxPending(), revision = ++cxReturnRevision;
    if (p) cxResumeSeen = String(p.d) + ":" + String(p.at);
    cxShownPending = p || null;
    var w = document.getElementById("cx-shop");
    if (!w) { w = document.createElement("div"); w.id = "cx-shop"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); document.body.appendChild(w); }
    if (!w.__cxReturn) { w.__cxReturn = true; w.addEventListener("click", cxClick); }
    function live() { return revision === cxReturnRevision; }
    function show(h) {
      if (!live()) return;
      if (window.__skySplashGo) window.__skySplashGo();   // B518T（C6）：這張窗一出來就收開場的黑底，不被蓋住
      w.innerHTML = '<div class="cxs-back" data-cx="close"></div><div class="cxs-sheet cxs-done"><div class="cxs-hd"><span>購買周邊</span><button type="button" data-cx="close" aria-label="關閉">✕</button></div><div class="cxs-body" role="status">' + h + '</div><div class="cxs-foot"><button type="button" class="cxs-cta" data-cx="close">好</button></div></div>';
      requestAnimationFrame(function () { if (live()) w.classList.add("in"); });
    }
    function unknown(missing) { show('<p class="cxs-big">付款狀態尚未確認</p><p>' + (missing ? '這個裝置找不到剛才的訂單資料。' : '還沒查到這筆付款。如果你已經付款，可能還在處理中，請稍後再查；關掉後可以在 SHOP 卡包下方按「重新確認付款」。') + '如果已經付款，請勿重複購買；請查看訂單確認信，或聯絡客服協助。</p>' + (missing ? '' : '<button type="button" class="cx9-ln" data-cx="recheck">重新確認</button>　') + '<a class="cx9-ln" href="mailto:heartbeats0693@gmail.com">聯絡客服</a>'); }
    if (!p) return unknown(true);
    show('<p class="cxs-big">確認付款中…</p><p>請稍等，已付款請勿重複購買。</p>');
    var n = 0, t0 = Date.now();
    function later() { if (!live()) return; if (++n >= 6 || Date.now() - t0 > 18000) return unknown(false); setTimeout(poll, 2500); }   // B518T（C6）：最慢約 25 秒內一定出現有按鈕的畫面（原本最久 51 秒）
    function poll() {
      if (!live()) return;
      var ac = window.AbortController ? new AbortController() : null, settled = false;
      var timer = setTimeout(function () { if (settled) return; settled = true; try { if (ac) ac.abort(); } catch (e) {} later(); }, 5000);
      fetch(SHOP_API + "/shop/status?d=" + encodeURIComponent(p.d), { cache: "no-store", signal: ac ? ac.signal : undefined }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
        if (settled || !live()) return; settled = true; clearTimeout(timer);
        if (j && j.paid === true) {
          /* B419T（CÉON 11/04）：卡包也用購買成功摘要（C 方案）。動畫、音效、震動由摘要放，一樣停在畫面上等使用者按 */
          cxForget(p); cxShownPending = null; cxClose();
          sumLand({ kind: "pack", no: j.tradeNo || "", label: p.nm || "", img: p.img ? asset(p.img) : "", qty: Number(p.qty) || 0, how: p.how || "", amt: Number(p.amt) || 0, email: p.email || "" });
          return;
        }
        if (j && j.paid === false && !cxWaitPaid) return cxBackUnpaid(p);   // B464T：卡包沒付款就回來 → 直接回確認訂單頁
        later();
      }).catch(function () { if (settled || !live()) return; settled = true; clearTimeout(timer); later(); });
    }
    poll();
  }
  /* B464T（CÉON 11/08）：卡包從綠界沒付款回來 → 不卡在「確認付款中」，直接回確認訂單頁，資料都還在。背景再確認 20 秒，付了就跳購買成功 */
  var cxWaitPaid = false, cxSilent = null;
  function cxBackUnpaid(p, left) {
    if (window.__skySplashGo) setTimeout(window.__skySplashGo, 0);   // B469T：回到原本的頁面就收開場畫面（買票、周邊、卡包同一套）
    cxShownPending = null; cxClose();
    /* B518T（C1）：後台說 paid:false 只代表「還沒查到付款紀錄」（B416T），不寫「還沒付款，不會扣款」；提示留到使用者再按付款為止；背景確認拉長到約 80 秒
       （C2）：記下「已經帶回來過一次」，之後回到 App 不再拉人；（C3）：整頁重新載入後表單是空的 → 帶回記得的資料 */
    cxMark(p, { bouncedAt: Date.now() });
    CX.busy = false; CX.err = ""; CX.note = left ? "" : CX_NOTE;
    if (left) { /* B550T：人已經離開結帳頁：不重開、不提示；下面的背景確認照跑，真的付了才跳購買成功 */ }
    else if (S.layers.indexOf("cxc") < 0) {
      cxPrefill(p); openLayer("cxc");
      if (!CX.items) { cxLoad(); var w0 = Date.now(), wi = setInterval(function () {   // 商品、寄送地區還沒載到：載到後再帶一次（國家、現場領取要看後台給的清單）
        if (!CX.items && Date.now() - w0 < 8000) return; clearInterval(wi);
        var el = layerEl("cxc"), ae = document.activeElement; if (!CX.items || !el || CX.busy || (ae && el.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) return;
        cxPrefill(p); cx9Paint(); }, 300); }
    } else cx9Paint();
    var t0 = Date.now(), tok = CX.backTok = {};
    (function bg() { setTimeout(function () {
      if (CX.backTok !== tok) return;
      if (Date.now() - t0 > cxBackMs()) { CX.backTok = null; return; }   // 時間到只停止背景確認，提示不收
      cxStatus(p.d, 6000).then(function (j) {
        if (CX.backTok !== tok) return;
        if (j && j.paid === true) return cxPaidGo();
        bg();
      });
    }, Date.now() - t0 < 20000 ? CONFIRM_STEP : 5000); })();   // 前 20 秒每 2 秒問一次，之後每 5 秒
  }
  function payNewest() {   /* B521T：四種付款（門票 tk／周邊 m／卡包 cx／寫信 dc）裡，最後一次去付的是哪一種 */
    var g = function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
    var a = g("tk:paying"), b = g("tk225:m"), c = g("cx:shop"), d = g("dc:paying");
    var L = [["tk", a && a.evId ? Number(a.t) || 0 : 0], ["m", b && b.no ? Number(b.at) || 0 : 0], ["cx", c && c.d && c.launched ? Number(c.at) || 0 : 0], ["dc", d && d.o ? Number(d.t) || 0 : 0]].sort(function (x, y) { return y[1] - x[1]; });
    return L[0][1] ? L[0][0] : "";
  }
  function cxResume() {
    if (/[?&](tkbought|tkmerch|tkphoto|dcback|dcopen)=/.test(location.search)) return;
    var nw0 = payNewest(); if (nw0 && nw0 !== "cx") return;   /* B521T：最後一次去付的不是卡包 → 不接手 */
    var p = cxPending(), key = p && String(p.d) + ":" + String(p.at);
    if (!p || !p.launched || p.dismissedAt || cxResumeSeen === key) return;   // B416T：使用者關掉過就不再自動跳，改由 SHOP 的「重新確認付款」手動查
    if (p.bouncedAt) {   // B518T（C2）：這筆已經帶回確認訂單頁一次了 → 之後回到 App 只在背景問一次，確定付了才跳出來，不再把人拉回結帳頁
      if (cxQuiet || CX.backTok || CX.busy) return; cxQuiet = true;
      (function ask(left) { cxStatus(p.d, 6000).then(function (j) {
        var c = cxPending(); if (!c || c.d !== p.d || c.at !== p.at || CX.busy || CX.backTok) { cxQuiet = false; return; }
        if (j && j.paid === true) { cxQuiet = false; var nv = $(C.merchNavSel); if (nv) nv.click(); return cxPaidGo(); }
        if (left > 0 && Date.now() - p.at < 10 * 60e3 && document.visibilityState === "visible") setTimeout(function () { ask(left - 1); }, 5000); else cxQuiet = false;   // 剛付不久：綠界通知可能晚到，多問幾次（約 30 秒）
      }); })(5);
      return;
    }
    var nav = $(C.merchNavSel); if (nav) nav.click();
    cxReturn();
  }
  var cxQuiet = false;
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") setTimeout(cxResume, 400); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) setTimeout(cxResume, 400); });
  (function () { if (document.getElementById("cx-style")) return; var st = document.createElement("style"); st.id = "cx-style"; st.textContent =
    "#sv3-merch .sv3-merch-wrap.cxp{aspect-ratio:399/720;width:min(124px,30%);top:-66px;right:16px;transform:rotate(5deg);filter:drop-shadow(0 18px 26px rgba(0,0,0,.6))}" +
    "#sv3-merch .sv3-merch-wrap.cxp img{object-fit:contain;border-radius:0}" +
    "#cx-shop{position:fixed;inset:0;z-index:100000;pointer-events:none}#cx-shop.in{pointer-events:auto}" +
    "#cx-shop .cxs-back{position:absolute;inset:0;background:rgba(0,0,0,.6);opacity:0;transition:opacity .25s}#cx-shop.in .cxs-back{opacity:1}" +
    "#cx-shop .cxs-sheet{position:absolute;left:0;right:0;bottom:0;max-height:92dvh;display:flex;flex-direction:column;background:#0f0e0c;border-top:1px solid rgba(214,182,111,.35);border-radius:22px 22px 0 0;transform:translateY(100%);transition:transform .28s cubic-bezier(.2,.8,.2,1);color:#EDE6D8;font-family:'Noto Sans TC',-apple-system,sans-serif}" +
    "#cx-shop.in .cxs-sheet{transform:none}" +
    "#cx-shop .cxs-hd{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 8px;font-size:13px;letter-spacing:.18em;color:#D6B66F}" +
    "#cx-shop .cxs-hd button{width:44px;height:44px;margin:-8px -10px -8px 0;background:none;border:0;color:#cfc6b4;font-size:18px}" +
    "#cx-shop .cxs-body{overflow:auto;padding:4px 20px 12px;-webkit-overflow-scrolling:touch}" +
    "#cx-shop .cxs-prod{display:flex;gap:14px;align-items:center;padding:6px 0 14px;border-bottom:1px solid rgba(214,182,111,.16)}" +
    "#cx-shop .cxs-prod img{width:58px;height:104px;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.6))}" +
    "#cx-shop .cxs-prod b{display:block;font-size:17px;font-weight:600;color:#F3EEEA}#cx-shop .cxs-prod small{display:block;font-size:12.5px;color:#a79f90;margin:3px 0 6px}#cx-shop .cxs-prod em{font-style:normal;font-family:'Bodoni Moda',serif;color:#D6B66F;font-size:16px}" +
    "#cx-shop .cxs-sec{margin:16px 0 8px;font-size:12px;letter-spacing:.14em;color:#c9a86a}" +
    "#cx-shop .cxs-qty{display:flex;align-items:center;gap:14px}#cx-shop .cxs-qty button{width:44px;height:44px;border-radius:50%;border:1px solid rgba(214,182,111,.45);background:rgba(214,182,111,.06);color:#F0DCA8;font-size:20px}#cx-shop .cxs-qty button[disabled]{opacity:.3}#cx-shop .cxs-qty b{min-width:24px;text-align:center;font-size:20px;font-weight:600}#cx-shop .cxs-qty small{color:#8f887b;font-size:12px}" +
    "#cx-shop .cxs-f{display:block;margin:0 0 10px}#cx-shop .cxs-f span{display:block;font-size:12px;color:#a79f90;margin:0 0 5px}" +
    "#cx-shop .cxs-f input,#cx-shop .cxs-f select,#cx-shop .cxs-f textarea{width:100%;box-sizing:border-box;min-height:46px;padding:11px 13px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:#17150f;color:#F3EEEA;font:500 16px/1.35 -apple-system,'PingFang TC',sans-serif;outline:none;-webkit-appearance:none;appearance:none}" +
    "#cx-shop .cxs-f textarea{resize:none}#cx-shop .cxs-f input:focus,#cx-shop .cxs-f select:focus,#cx-shop .cxs-f textarea:focus{border-color:rgba(214,182,111,.7)}" +
    "#cx-shop .cxs-sum{margin:14px 0 6px;padding:12px 14px;border-radius:12px;background:rgba(214,182,111,.06);border:1px solid rgba(214,182,111,.18)}#cx-shop .cxs-sum div{display:flex;justify-content:space-between;font-size:14px;color:#cfc6b4;margin:3px 0}#cx-shop .cxs-sum .tot{margin-top:8px;padding-top:8px;border-top:1px solid rgba(214,182,111,.18);color:#F3EEEA}#cx-shop .cxs-sum .tot b{color:#F0DCA8;font-size:18px}" +
    "#cx-shop .cxs-mth{display:grid;grid-template-columns:1fr 1fr;gap:10px}#cx-shop .cxs-mth button{min-height:60px;padding:10px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:#17150f;color:#cfc6b4;text-align:left;font:500 15px/1.3 -apple-system,'PingFang TC',sans-serif}#cx-shop .cxs-mth button b{display:block;color:#F3EEEA;font-weight:600}#cx-shop .cxs-mth button small{display:block;font-size:12px;color:#8f887b;margin-top:3px}#cx-shop .cxs-mth button.on{border-color:rgba(214,182,111,.8);background:rgba(214,182,111,.1)}#cx-shop .cxs-mth button.on b{color:#F0DCA8}" +
    "#cx-shop .cxs-note{margin:10px 0 0;padding-left:18px;font-size:12px;line-height:1.7;color:#8f887b}" +
    "#cx-shop .cxs-msg{min-height:18px;margin:8px 0 0;font-size:13px;color:#F2A38F}" +
    "#cx-shop .cxs-foot{padding:10px 20px calc(14px + env(safe-area-inset-bottom));border-top:1px solid rgba(214,182,111,.12)}" +
    "#cx-shop .cxs-cta{width:100%;min-height:52px;border:0;border-radius:999px;background:linear-gradient(90deg,#B8964F,#D6B66F 52%,#F0DCA8);color:#17130B;font:600 16px/1 -apple-system,'PingFang TC',sans-serif;letter-spacing:.06em}#cx-shop .cxs-cta[disabled]{opacity:.45}" +
    "#cx-shop .cxs-done .cxs-body{padding:18px 22px 6px;font-size:14.5px;line-height:1.75;color:#cfc6b4}#cx-shop .cxs-big{font-family:'Noto Serif TC',serif;font-size:24px;color:#F3EEEA;margin:0 0 8px}" +
    "@media (prefers-reduced-motion: reduce){#cx-shop .cxs-sheet,#cx-shop .cxs-back{transition:none}}" + CSS279 + ".tk-layer[data-layer=cxl]{--bg:#0B0A09;--bg-top:#1a1610;padding:0 0 calc(110px + env(safe-area-inset-bottom))}.cxl-h{margin:10px 0 0;font-family:\"Noto Serif TC\",\"Songti TC\",serif;font-weight:600;font-size:clamp(26px,8vw,32px);letter-spacing:.04em;color:#F3EEEA}.cxl-s{margin:6px 0 16px;color:#A39B8E;font-size:14px}.cxl-item{display:flex;gap:10px;width:100%;text-align:left;margin:0 0 14px;padding:16px;border-radius:20px;border:1px solid rgba(217,184,126,.28);background:linear-gradient(170deg,#17141a,#0e0c10);color:#F3EEEA;font:inherit;cursor:pointer;min-height:176px;-webkit-tap-highlight-color:transparent}.cxl-item:active{transform:scale(.99)}.cxl-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}.cxl-nm{font-family:\"Noto Serif TC\",\"Songti TC\",serif;font-weight:600;font-size:19px;line-height:1.35}.cxl-mt{font-size:13px;line-height:1.55;color:#A39B8E}.cxl-pr{font-family:\"Noto Serif TC\",serif;font-weight:600;font-size:20px;color:#E8BF7A;margin-top:4px}.cxl-pr small{font:400 13px -apple-system,\"PingFang TC\",sans-serif;color:#CFC7BA}.cxl-go{margin-top:auto;align-self:flex-start;color:#E8BF7A;font-size:15.5px;border-bottom:1px solid #E8BF7A;padding:6px 0 4px;min-height:32px}.cxl-go i{font-style:normal}.cxl-pic{flex:none;width:31%;display:flex;align-items:center;justify-content:center}.cxl-pic img{width:100%;max-width:130px;transform:rotate(6deg)}.cxl-env svg{width:100%;max-width:130px;height:auto}.cxl-letter{border-color:rgba(219,172,184,.45);background:radial-gradient(90% 90% at 85% 50%,rgba(219,172,184,.13),transparent 60%),linear-gradient(170deg,#1b1519,#0e0c10)}.cxl-tag{align-self:flex-start;font-size:11px;letter-spacing:.12em;color:#ebc4cb;border:1px solid rgba(219,172,184,.5);border-radius:8px;padding:3px 7px}.cxl-demo{align-self:flex-start;display:inline-flex;gap:6px;align-items:center;font-size:12px;color:#e9d3d2}.cxl-demo b{font-size:10px;letter-spacing:.12em;color:#2a1d16;background:#f1dba8;padding:2px 5px;border-radius:4px}.tk-layer[data-layer=dcl]{--bg:#0E0D12;--bg-top:#0E0D12;padding:0;overflow:hidden}.dcl{position:absolute;inset:0;padding-top:env(safe-area-inset-top)}.dcl-f{display:block;width:100%;height:100%;border:0;background:#0E0D12}\
.sv3-merch-wrap.ltf{aspect-ratio:300/260;width:min(172px,44%);top:-30px;right:2px;transform:rotate(-5deg);filter:drop-shadow(0 16px 24px rgba(0,0,0,.55))}\
.sv3-merch-wrap.ltf img{object-fit:contain;border-radius:0}\
.ltf-t{color:#F3D9DE;font-weight:600}\
.ltf-more{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-top:6px;padding:0;border:0;background:none;color:#CFC7BA;font:inherit;font-size:14px;cursor:pointer;-webkit-tap-highlight-color:transparent}\
.ltf-more i{font-style:normal}\
body.dcl-open #a2tip,body.dcl-open #__sigBar,body.cxl-open #a2tip,body.cxl-open #__sigBar{visibility:hidden}";
    document.head.appendChild(st); })();

  /* ---------- 事件 ---------- */
var C128=["11011001100", "11001101100", "11001100110", "10010011000", "10010001100", "10001001100", "10011001000", "10011000100", "10001100100", "11001001000", "11001000100", "11000100100", "10110011100", "10011011100", "10011001110", "10111001100", "10011101100", "10011100110", "11001110010", "11001011100", "11001001110", "11011100100", "11001110100", "11101101110", "11101001100", "11100101100", "11100100110", "11101100100", "11100110100", "11100110010", "11011011000", "11011000110", "11000110110", "10100011000", "10001011000", "10001000110", "10110001000", "10001101000", "10001100010", "11010001000", "11000101000", "11000100010", "10110111000", "10110001110", "10001101110", "10111011000", "10111000110", "10001110110", "11101110110", "11010001110", "11000101110", "11011101000", "11011100010", "11011101110", "11101011000", "11101000110", "11100010110", "11101101000", "11101100010", "11100011010", "11101111010", "11001000010", "11110001010", "10100110000", "10100001100", "10010110000", "10010000110", "10000101100", "10000100110", "10110010000", "10110000100", "10011010000", "10011000010", "10000110100", "10000110010", "11000010010", "11001010000", "11110111010", "11000010100", "10001111010", "10100111100", "10010111100", "10010011110", "10111100100", "10011110100", "10011110010", "11110100100", "11110010100", "11110010010", "11011011110", "11011110110", "11110110110", "10101111000", "10100011110", "10001011110", "10111101000", "10111100010", "11110101000", "11110100010", "10111011110", "10111101110", "11101011110", "11110101110", "11010000100", "11010010000", "11010011100"];
  /* ════════════════════════════════════════════════════════════════
     B202T · 購買頁（選票種 → 票種詳情 → 購買確認 → 購買成功）
     ✏️ 活動主視覺文字改 BUY_TEXT；價格/席次/福利從 Worker 場次資料讀
     ════════════════════════════════════════════════════════════════ */
  var BUY_TEXT = {
    "meet-20261227": { kicker: "CHANCE", title: ["BIRTHDAY", "PARTY"], ticket: "生日會入場券", city: "TAIPEI", tag: "MUSIC · FRIENDS · SPECIAL NIGHT", short: "BIRTHDAY PARTY", shared: ["離場HI FIVE", "6號小卡", "隨機海報1張"], ppNote: "",   /* B341T：CÉON 10/29 跟後台票種福利一致（原：MV 首映、照片下載…） */
      /* B337T：生日會資訊（CÉON 10/29 13:21 提供原文，一字不改；英文在 shop-language.js 逐行對照）。每個陣列＝一段
         B349T：CÉON 10/30 確認座位名額 120 名、11/15 12:00（台北時間）開放購票。B352T：取消提前購買，所有人同時開賣 */
      info: { title: "生日會資訊",
        /* B437T（CÉON 11/06）：購票頁只放重點，順序照買票的人想知道的：得到什麼 → 什麼時候、在哪 → 名額。原文 groups 一字不動，放進付款前的購票須知 */
        key: { upd: "12/04 更新", doors: "14:00", also: "大合照、有獎問答、抽人形看板和品牌好禮", time: "14:00 入場・14:30 開始・16:30 撤場", flow: ["12:00–17:00|生日應援影片在 8F 影城大電視牆輪播，歡迎拍照。", "13:00 起|到 8F A 廳旁長桌排隊領取小卡與海報。", "14:00 起|開放入場，入場時發放 HI FIVE 互動手環；14:30 活動開始。", "16:30|撤場。"], seat: "門票皆有座位號碼，依票面座位入座即可，無須一早排隊。", dress: "自由參加。場內主題色為勃根地紅，想呼應主題，穿搭或配件帶點酒紅就可以。", merch: "四色海報 × 燙金小卡，海報與小卡採同一套造型拍攝。", cap: "120 名", sale: "11月22日下午1點準時開賣", ask: "活動問題請私訊微風國際 IG；App 技術問題請寫信到 heartbeats0693@gmail.com", prog: ["新MV曝光", "粉絲QA時間", "歌曲演唱", "粉絲抽獎回饋及互動", "生日驚喜環節", "粉絲心願單抽選回覆(對成晞未來的工作心願或是期待發生的事情)", "離場HI FIVE（可以合照、送禮物或卡片，也可以錄一段話）"], progNote: "入場領手環，離場互動時間依手環數量累計：每張門票 30 秒，16:30 撤場。接下來的個人演唱會也會安排 1 對 1 互動。" },   /* B585T（CÉON 11/17）：90 分鐘活動內容＋離場可自拍、每位 30 秒 */   /* B584（CÉON 11/16）：開賣改 11/22（日）13:00；票含隨機海報 1 張；活動問題找微風、技術問題找平台 */
        groups: [
        ["地點：微風影城8樓A廳", "票價：1,880元(含離場HI FIVE、6號小卡及隨機海報1張)", "座位名額：120名", "時間：14:00開始入場、14:30活動開始、16:30撤場"],
        ["11月22日下午1點準時開賣 (小卡與海報請於當日13:00起至8F A廳旁長桌排隊領取)", "入場出示 App「我的票」或門票信裡的 QR；手機無法顯示時，可報購買姓名＋手機後 4 碼核對", "另販售周邊海報A3一組4張 880元 限量100組", "海外專屬組合：1,280元，含6號卡及海報組4張，限量30組（不含入場）", "運費另計：亞洲區250元／海外區500元", "周邊：生日會當天 13:00 起，到 8F A 廳旁長桌出示票券 QR 領取。" /* B563T */],
        ["90分鐘見面會活動內容包含", "新MV曝光/粉絲QA時間/歌曲演唱/粉絲抽獎回饋及互動/生日驚喜環節/粉絲心願單抽選回覆(對成晞未來的工作心願或是期待發生的事情)/離場HI FIVE（可以合照、送禮物或卡片，也可以錄一段話）", "入場領手環，離場互動時間依手環數量累計：每張門票 30 秒，16:30 撤場。接下來的個人演唱會也會安排 1 對 1 互動。", "離場HI FIVE：可以合照、送禮物或卡片，也可以錄一段話", "最後會拍大合照/現場會有有獎問答及抽人形看板、品牌好禮(當日入場會提供抽獎號碼/照購買票數提供同等抽獎獎號)"]
      ],
        /* B465T（CÉON 11/08）：完整購票須知只放其他地方沒寫過的事（從上面原文整理） */
        day: ["12:00–17:00 生日應援影片在 8F 影城大電視牆輪播，歡迎拍照。", "13:00 起，到 8F A 廳旁長桌排隊領取小卡與海報；有買周邊的人出示票券 QR 領取。", "入場時發放 HI FIVE 互動手環，離場互動時間依手環數量累計：每張門票 30 秒，16:30 撤場。離場時可以合照、送禮物或卡片，也可以錄一段話。", "門票皆有座位號碼，依票面座位入座即可，無須一早排隊。", "最後會拍大合照，現場有有獎問答，還會抽人形看板和品牌好禮；入場時依購買張數發抽獎號碼。", "Dress Code 自由參加：場內主題色為勃根地紅，想呼應主題，穿搭或配件帶點酒紅就可以。", "活動相關問題，請私訊微風國際 IG；App 的技術問題，請寫信到 heartbeats0693@gmail.com。"] } },
    _default:        { kicker: "CHANCE", title: ["LIVE"], city: "TAIPEI", tag: "MUSIC · FRIENDS · SPECIAL NIGHT", short: "LIVE" },
    assets: { hero: "shop-assets/buy-hero.jpg", thumb: "shop-assets/buy-thumb.jpg", ticket: "shop-assets/buy-ticket.jpg" },
    note: "※ 現場流程時間以當日公告為準",
    limitNote: "每個帳號這場最多 5 張（含付款中的訂單；轉讓出去的票也算）；票都寄到同一個 Email，可在 App 轉讓給朋友"
  };
  /* B351T：隔離測試場 meet-test 用同一份生日會文字（跟 ENTRY_RULES、周邊示意圖一樣），測試畫面才跟正式一致 */
  BUY_TEXT["meet-test"] = BUY_TEXT["meet-20261227"];
  /* ════════════════════════════════════════════════════════════════
     C14 · 2027/2/14 CHANCE 出道十年 首場演唱會（三種票、不選位）
     畫面流程照 12/27 生日會：活動頁 → 登入 → 結帳 → 付款面板 → 購買成功 → 我的票。
     ✏️ 要改的字都在 C14 這一塊；價格、張數、福利從後台場次資料讀。
     ════════════════════════════════════════════════════════════════ */
  var C14 = {
    photo: "shop-assets/concert-0214/shop-portrait-test.jpg",   /* C1 · SHOP */
    hero: "shop-assets/concert-0214/hero.jpg?v=10c",         /* 主頁滿版照片（CÉON 12/25：B1 掌心選定版，標題已經在圖上） */
    home: "shop-assets/concert-0214/home.jpg",         /* 選票頁小圖、門票上的照片 */
    tier: { vvip: "shop-assets/concert-0214/tier-vvip.jpg?v=2", vip: "shop-assets/concert-0214/showcase/vip.webp?v=2", ga: "shop-assets/concert-0214/tier-ga.jpg?v=2" },   /* 買完的票，每種票一張照片（1200×760，人在右、左邊留黑放字）；選票和結帳不放照片 */
    title: ["出道十年", "首場演唱會"],
    /* 選票：三種票照同一個順序比；沒寫的就是「沒有」。文字｜小字 */
    cmp: [["和成晞一對一 60 秒", { vvip: "和成晞一對一 60 秒｜拍照、簽名、聊天、握手｜60 秒包含換人約 10 秒" }], ["看最後 10 分鐘試音", { vvip: "看最後 10 分鐘試音" }], ["特卡、海報", { vvip: "特卡基本款＋海報", vip: "特卡 2 張" }], ["散場和成晞擊掌", { vvip: "散場和成晞擊掌", vip: "散場和成晞擊掌" }], ["看整場演出", { vvip: "看整場演出", vip: "看整場演出", ga: "看整場演出" }], ["全場大合照", { vvip: "全場大合照", vip: "全場大合照", ga: "全場大合照" }]],
    /* 選票卡片上的短寫，內容要跟 cmp 一樣 */
    has: { vvip: [["一對一 60\u00a0秒", "1:1 for 60\u00a0sec"], ["看試音", "soundcheck"], ["特卡＋海報", "special card + poster"], ["散場擊掌", "high five"], ["看演出", "the show"], ["大合照", "group photo"]], vip: [["特卡 2\u00a0張", "2 special cards"], ["散場擊掌", "high five"], ["看演出", "the show"], ["大合照", "group photo"]], ga: [["看演出", "the show"], ["大合照", "group photo"]] },
    /* 比較票種那張表：一列一項，1 是有、沒寫是沒有；內容要跟 cmp 一樣 */
    tab: [["典藏票與黑封", "Collector’s ticket & sleeve", { vvip: 1 }], ["看整場演出", "The full show", { vvip: 1, vip: 1, ga: 1 }], ["一對一", "1V1 time", { vvip: ["60 秒含約 10 秒換人", "60 sec incl. ~10 sec to switch"] }], ["看試音", "Sound check", { vvip: ["最後 10\u00a0分鐘", "last 10\u00a0min"] }], ["特卡", "Special card", { vvip: ["基本款", "Basic"], vip: ["2 張", "2 cards"] }], ["海報", "Poster", { vvip: 1 }], ["散場和成晞擊掌", "High five after the show", { vvip: 1, vip: 1 }], ["全場大合照", "Group photo", { vvip: 1, vip: 1, ga: 1 }]],
    mail: "heartbeats0693@gmail.com",
    tbd: { ga: 1 },   /* 張數還沒定的票種（跟購票須知一樣寫「待定」）；CÉON 定了就把那一個拿掉 */
    doors: { vvip: "15:40", vip: "17:00", ga: "17:10" },
    rules: ["購票成功後，入場 QR 會馬上出現在「我的票」，門票信裡也有。", "進場時間：1V1 席 15:40、前區 17:00、後區 17:10。", "全場站立，同一區先到先站，晚到不保留位置。", "掃 QR 後換手環，請戴到散場。", "現場可能會核對購票姓名和手機後 4 碼。朋友轉讓給你的票，看 QR 就可以。", "票可以轉讓給朋友。轉讓連結 10 分鐘內有效，最晚 2/14 14:45 前收下。朋友收下後，你的 QR 才會失效。", "會場訊號不好的話，進場前先打開這張票。"]
  };
  function is14(e) { return (e && typeof e === "object" ? e.id : e) === "meet-20270214"; }
  function c14Doors(k) { return C14.doors[k] || ""; }
  function c14Perks(k) { return (k === "vvip" ? [o14L("編號典藏票與黑封（報到時領取）", "Numbered collector’s ticket and black sleeve at check-in")] : []).concat(C14.cmp.map(function (r) { return (r[1][k] || "").split("｜")[0]; }).filter(Boolean)); }   /* 這種票包含什麼（選票、這筆買的是、我的票都用這一份） */
  BUY_TEXT["meet-20270214"] = { kicker: "CHANCE", title: ["THE SKY"], ticket: "演唱會門票", city: "TAIPEI", tag: "", short: "THE SKY", shared: [] };
  function c14Li(a) { return '<li>' + esc(a) + '</li>'; }
  /* B638T：這個帳號買過幾張。跟後台同一種算法：自己買的＋轉讓出去的都算，朋友送的不算；沒登入是 0 */
  function o14Mine(ev, k) { return !S.session || !ev ? 0 : ticketsFor(ev.id).filter(function (t) { return !(t.buy && t.buy.given) && (!k || t.tier === k); }).length + outFor(ev.id).filter(function (t) { return !k || t.tier === k; }).length; }
  function o14Full(ev) { return o14Mine(ev) >= TQ_MAX; }
  function c14Own(ev, T) { return o14Full(ev) || Number(T.max) > 0 && o14Mine(ev, T.key) >= Number(T.max); }
  /* 這支手機還保留著、確定還沒付的那一筆（重新整理、刷卡欄位打不開之後可以接著付） */
  function o14Held(ev) { var lo = lastOrder(ev && ev.id); return lo && S.p14Ok === lo.no && Math.min(Number(lo.end), S.n14HoldNo === lo.no ? S.n14HoldEnd : Infinity) - Date.now() > 20e3 && S.session && String(lo.email).toLowerCase() === String(myEmail()).toLowerCase() ? lo : null; }
  function o14HeldIs(ev, T, b) { var lo = T && o14Held(ev); return lo && lo.tier === T.key && Number(lo.tq) === tQ(b, T) ? lo : null; }
  /* 現在最多能買幾張：剩下的、現在真的可以保留的（後台給的 free，自己正保留的要加回來）、這個帳號還能買的，取最小 */
  /* One stock decision for the list, comparison, venue, quantity and final submit.
     "left" includes other people's unpaid holds. A zero "free" really is zero.
     We can count our own hold only after the order check for this signed-in buyer. */
  function n14Supply(ev, t) {
    function stop(why, brief) { return { cap: 0, reason: why, short: brief || why }; }
    if (!t || !ev) return stop(o14L("請選擇票種", "Choose a ticket"));
    if (S.buy && S.buy.evId === ev.id && S.buy.n14Closed) return stop(o14L("活動已結束", "Event ended"));
    var pre = laState(ev).notOpen, left = Number(tierLeft(t)), max = Number(t.max || 0);
    var held = o14Held(ev), own = held && held.tier === t.key ? Number(held.tq) || 0 : 0;
    var free = t.free == null ? left : Number(t.free);
    var limit = Math.min(TQ_MAX - o14Mine(ev), max > 0 ? max - o14Mine(ev, t.key) : TQ_MAX);
    if (!Number.isSafeInteger(Number(t.price)) || Number(t.price) < 1 ||
        !Number.isSafeInteger(left) || !Number.isSafeInteger(max) || max < 0 ||
        !Number.isSafeInteger(free) || free < 0 || !Number.isSafeInteger(own) || own < 0)
      return stop(o14L("票況更新中", "Updating availability"), o14L("更新中", "Updating"));
    if (left < 1) return stop(o14L("已售完", "Sold out"));
    if (limit <= 0) return stop(o14Full(ev) ? o14L("已達每人 5 張上限", "5-ticket limit reached") : o14L("已達這個票種的購買上限", "Limit reached for this ticket"), o14L("已買滿", "Limit"));
    if (!pre && !t.onSale) return stop(o14L("暫停販售", "Sales paused"), o14L("暫停", "Paused"));
    var available = pre ? left : Math.min(left, free + own);
    if (!available) return stop(o14L("其餘票券都在付款中", "All remaining tickets are on hold"), o14L("保留中", "On hold"));
    return { cap: Math.min(limit, available), left: available, reason: "", short: "" };
  }
  function o14Cap(ev, T) { return n14Supply(ev, T).cap; }
  function n14Quote(T, b) { return T.key + "/" + Number(T.price) + "/" + Number(b.tq || 1); }
  function n14Review(b) { b.again = !!(b.tOk || b.again); b.tOk = false; }
  function o14Fix(ev, T, b) {
    if (!ev || !T || !b) return;
    var c = o14Cap(ev, T), wanted = Number(b.tq);
    if (!Number.isSafeInteger(wanted) || wanted < 1) { b.tq = 1; n14Review(b); }
    if (b.n14Offer && b.n14Offer.split("/")[0] === T.key && b.n14Offer.split("/")[1] !== String(Number(T.price))) b.n14PriceChanged = true;
    if (b.n14Checking) return;
    if (c && wanted > c) { b.tq = c; b.cut = c; }
    var offer = n14Quote(T, b);
    if (b.n14Offer && b.n14Offer !== offer) n14Review(b);
    b.n14Offer = offer;
    if (!c) { n14Review(b); return; }
    var lo = o14HeldIs(ev, T, b);
    if (lo && S.heldOk !== lo.no && !b.again && !b.cut && !b.n14OptOut && (!lo.amt || Number(lo.amt) === coTotal(ev, T, b))) {
      S.heldOk = lo.no; b.tSeen = b.tOk = true;
    }
  }
  function c14Kinds(ev) {
    var P = (ev.tiers || []).map(function (t) { return +t.price; }).filter(function (p) { return isFinite(p) && p > 0; });
    if (!P.length) return o14L("票價待公布", "Prices to come");
    var lo = Math.min.apply(null, P), hi = Math.max.apply(null, P);
    return nt(lo) + (lo === hi ? "" : " – " + hi.toLocaleString("en-US")) + o14L(" · 全場站立", " · All standing");
  }
  /* 0214 only. A keepsake is never an admission credential. No sample QR,
     order number or checkout mutation belongs in the preview. */
  function n14Stamp() { return window.n14Seal ? window.n14Seal.ornament() : ""; }
  function n14Art(file) {
    return esc(asset("shop-assets/concert-0214/showcase/" + file + "?v=2"));
  }
  function n14GiftLink(ev, cover) {
    var T = (ev.tiers || []).find(function (t) { return t.key === "vvip"; });
    if (!T) return "";
    return '<button type="button" class="n14-gift' + (cover ? ' on-cover' : '') + '" data-act="n14-gift">' +
      '<i aria-hidden="true" style="background-image:url(' + n14Art('sleeve.webp') + ')"></i>' +
      '<span><b>' + o14L("1V1 席限定 · 實體典藏票", "1V1 exclusive · Collector’s ticket") +
      '</b><span>' + o14L("看金鑽細節與三款票面", "Preview the set and digital tickets") + '</span></span>' +
      '<svg aria-hidden="true" width="19" height="24" viewBox="0 0 19 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m6 5 7 7-7 7"/></svg></button>';
  }
  function n14Gallery() {
    if (o14Busy() || document.getElementById("r14")) return;
    var checkout = o14On(), ev = checkout ? buyEvent(S.buy.evId) : eventById("meet-20270214");
    if (!is14(ev)) return;
    var tier = (ev.tiers || []).find(function (t) { return t.key === "vvip"; });
    if (!tier) return;
    var online = !n14EvState() && !laState(ev).soldOut && !laState(ev).notOpen;
    var amount = Number(tier.price), price = Number.isSafeInteger(amount) && amount > 0 ? esc(nt(amount)) : "";
    var tierSold = !n14EvState() && Number(tierLeft(tier)) === 0;
    var soldNote = tierSold ? '<p class="ed-availability" role="status">' +
      o14L("1V1 已售完", "1V1 sold out") + '</p>' : "";
    var printed = {vvip:4880, vip:2880, ga:1480}, date = n14Date(ev);
    var currentArt = date.year === "2027" && date.date === "02.14" && date.time === "17:45" &&
      ev.tiers.length === 3 && Object.keys(printed).every(function (key) {
        return ev.tiers.some(function (t) { return t.key === key && Number(t.price) === printed[key]; });
      });
    var alt = o14L("十瓣金鑽典藏票與黑色封套", "Gold collector’s ticket and black sleeve");
    var e = r14Page(o14L("票券預覽", "Ticket preview"),
      '<div class="n14-edition">' +
      '<div class="ed-tabs"><button type="button" data-ed="paper" aria-pressed="true">' + o14L("1V1 典藏票", "Collector’s ticket") +
      '</button><button type="button" data-ed="digital" aria-pressed="false">' + o14L("三款電子票", "Digital tickets") + '</button></div>' +
      '<section data-view="paper"><div class="ed-media"><img src="' + n14Art('sleeve.webp') + '" width="1200" height="900" alt="' + alt + '">' +
      '<button type="button" class="ed-play"><span aria-hidden="true">▶</span> ' + o14L("播放 6 秒短片", "Play 6s film") + '</button></div>' +
      '<div class="ed-info"><h3>' + o14L("十瓣金鑽", "Gold Diamond") + '</h3><strong>' + o14L("1V1 席", "1V1") + '　' + price + '</strong></div>' + soldNote +
      '<p>' + o14L("每張 1V1 席附一張獨立編號的典藏票與黑色封套。請於 15:40 前報到，現場領取。", "Each 1V1 ticket includes one numbered collector’s ticket in a black sleeve. Check in by 15:40 to collect yours.") + '</p>' +
      '<p class="ed-entry">' + o14L("典藏票僅供收藏。入場請出示電子票 QR。", "Show your digital QR for entry. The collector’s ticket is a souvenir.") + '</p>' +
      '<img loading="lazy" src="' + n14Art("detail.webp") + '" width="1200" height="720" alt="' + o14L("CHANCE 立體金鑽字細節", "Close-up of the faceted CHANCE lettering") + '">' +
      '<p>' + o14L("十片花瓣紀念出道十年。票側的 CHANCE 字樣以金邊勾勒，光線掠過時，切面一一亮起。", "Ten petals mark ten years. Light catches each facet of the gold-edged CHANCE lettering.") + '</p>' +
      '<img loading="lazy" src="' + n14Art("front.webp") + '" width="1800" height="600" alt="' + o14L("典藏票正面", "Collector’s ticket front") + '"><p class="ed-note">' +
      o14L("畫面為設計示意，紙張與加工效果以實品為準。", "Design preview. Paper and finish may vary.") + '</p></section>' +
      '<section data-view="digital" hidden>' + soldNote + '<p class="ed-entry">' + o14L("每張電子票都有自己的入場 QR。購票後到「我的票」查看，入場時一人一碼。", "Each ticket has its own entry QR in My tickets. Show one code per person.") +
      '</p>' + (currentArt ? '<img loading="lazy" src="' + n14Art(sxEN() ? "three-en.webp" : "three.webp") + '" width="1200" height="1260" alt="' + o14L("金鑽、純黑鏡銀與玫瑰金三款電子票設計", "Gold diamond, mirror silver on black and rose gold ticket designs") + '">' : "") +
      '<dl>' + (ev.tiers || []).map(function (t) {
        return '<div><dt>' + esc(o14Name(t)) + '</dt><dd>' + esc(t.key === "vvip" ? o14L("15:40 前報到", "Check in by 15:40") : o14L(c14Doors(t.key) + " 進場", "Doors " + c14Doors(t.key))) + '</dd><dd>' + esc(nt(t.price)) + '</dd></div>';
      }).join("") + '</dl><p>' + o14L("只有 1V1 席另附實體典藏票。前區和後區使用電子票。", "Only 1V1 includes a physical collector’s ticket. Front Standing and Back Standing are digital only.") + '</p></section></div>',
      '<button type="button" class="go" data-r14>' + (checkout ? o14L("回到選票", "Back to tickets") : online ? o14L("選擇票種", "Choose tickets") : o14L("返回活動", "Back to event")) + '</button>',
      function () {
        if (video) video.pause();
        if (e.__read && !checkout && online && !n14EvState() && !o14Busy()) o14Open(null);
      });
    e.classList.add("n14-artpage");
    var video, play = e.querySelector(".ed-play"), media = e.querySelector(".ed-media");
    function fallback() {
      if (video) video.hidden = true;
      play.hidden = false;
      play.disabled = true;
      play.textContent = o14L("影片暫時無法播放", "Film unavailable");
    }
    e.addEventListener("error", function (v) {
      if (v.target.tagName === "IMG") { v.target.hidden = true; v.target.parentElement.classList.add("ed-missing"); }
    }, true);
    e.querySelectorAll("[data-ed]").forEach(function (tab) {
      tab.onclick = function () {
        if (video) video.pause();
        e.querySelectorAll("[data-ed]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === tab)); });
        e.querySelectorAll("[data-view]").forEach(function (p) { p.hidden = p.dataset.view !== tab.dataset.ed; });
        e.querySelector(".sc").scrollTop = 0;
      };
    });
    play.onclick = function () {
      if (!video) {
        video = document.createElement("video");
        video.playsInline = true; video.muted = true; video.controls = true;
        video.setAttribute("aria-label", alt);
        video.addEventListener("error", fallback);
        video.onended = function () { video.hidden = true; play.hidden = false; };
        media.appendChild(video);
        video.src = asset("shop-assets/concert-0214/showcase/light.mp4?v=2");
      }
      play.hidden = true; video.hidden = false;
      var playing = video.play();
      if (playing && playing.catch) playing.catch(function (err) { if (e.isConnected && err.name !== "AbortError") fallback(); });
    };
  }

  function c14BuyHTML(ev, n) {
    c14Css();
    var st = laState(ev), d = n14Date(ev), pre = st.notOpen && !st.soldOut;
    var next = st.soldOut ? o14L("已售完 · 看票種", "Sold out · View") : pre ? o14L("先選票、填資料", "Plan ahead") : o14L("選擇票種", "Choose tickets");
    var issue = n14EvState();
    if (issue) next = o14L("更新票況", "Refresh");
    return '<div class="c14h n14-detail">' +
      '<div class="c14-top"><button type="button" data-act="back"><i aria-hidden="true">‹</i><span>' + o14L("返回", "Back") + '</span></button><button type="button" data-act="open-wallet"><span>' + o14L("我的票", "Tickets") + '</span>' + (n ? ' <b>' + n + '</b>' : '') + '</button></div>' +
      '<div class="c14-pic" role="img" aria-label="' + o14L("CHANCE 十週年演唱會主視覺", "CHANCE 10th anniversary portrait") + '"><span class="n14-plate" aria-hidden="true"><span><span>CHANCE</span>10<sup>th</sup></span></span><span class="n14-image" style="background-image:url(' + esc(asset(C14.hero)) + ')"></span></div>' +
      '<div class="c14-ft"><div class="c14-tx"><div class="r"><b class="d">' + esc(d.date) + '</b>' +
      '<h1><span class="n14-sr">CHANCE ' + esc(d.year || "") + ' </span>' + o14L('出道十年<br>首場演唱會', 'First Solo <br>Concert') + '</h1></div>' +
      '<p class="n14-clock"><span>' + esc(d.day) + ' ' + esc(d.time) + '</span><i aria-hidden="true">·</i><span>' + esc(n14Place(ev)) + '</span></p><p>' + esc(issue ? n14BuyBlock() : c14Kinds(ev)) + '</p></div>' +
      (!issue ? n14GiftLink(ev, true) : "") +
      (pre ? cdBoxes("c14-cd") : '') + '<div class="c14-bar"><button type="button" class="c14-know" data-act="buy-terms">' + o14L("購票須知", "Rules") + '</button>' +
      '<button type="button" class="c14-go' + (st.soldOut ? " off" : "") + '" data-act="' + (issue ? "n14-refresh" : "c14-open") + '">' + (!issue && !pre && !st.soldOut ? n14Stamp() : "") + next + '</button></div></div></div>';
  }
  function c14RulesSheet() {
    c14Css();
    sheet('<h3>入場須知</h3><ul class="c14-rules">' + C14.rules.map(c14Li).join("") + '</ul><button class="tk-btn p" data-sact="close">知道了</button>');
  }
  /* ════════ O14 · 選票與結帳合成一頁（Codex 設計，CÉON 12/23 選）════════
     只換畫面：付款、鎖名額、綠界都走原本的 startPayment → payNow，這裡不碰。
     選票、張數、同意用 o14Sync 只更新那幾塊；姓名手機的欄位不重畫，打到一半不會不見。 */
  function o14L(zh, en) { return sxEN() ? en : zh; }
  function o14On() { var b = S.buy; return !!(b && b.kind === "meet" && is14(b.evId)); }
  function o14Busy() { return !!S.payBusy || !!document.querySelector('.tk-layer[data-layer=checkout] .o14-pay.pm-busy, #ecpg-sheet.in.ecpg-14'); }   /* 付款送出後到綠界面板出現前，不能改票種和張數（不然畫面和訂單會不一樣） */
  function o14Pick() { try { return JSON.parse(lsGet("tk:o14") || "null") || {}; } catch (e) { return {}; } }
  function o14Keep() { var b = S.buy; if (!o14On()) return; S.o14 = { tier: b.tier || null, tq: b.tq || 1, tSeen: !!b.tSeen, tOk: !!b.tOk, n14Offer: b.n14Offer, n14OptOut: b.n14OptOut }; lsSet("tk:o14", JSON.stringify({ tier: b.tier || null, tq: b.tq || 1 })); }   /* 開賣前先選好的票種和張數，關掉 App 再打開還在；同意要本人每次自己勾 */
  function o14Open(tier) {
    var ev = eventById("meet-20270214"); if (!ev) return openLayer("buy");
    var o = S.o14 || o14Pick(), T = (ev.tiers || []).filter(function (t) { return t.key === (tier || o.tier); })[0];
    S.buyEv = ev.id; S.pre = {}; S.buySel = T ? T.key : null; createOrder(ev.id, T ? T.key : null);
    S.buy.tq = Number.isSafeInteger(Number(o.tq)) && o.tq > 0 ? Number(o.tq) : 1;
    var same = S.o14 === o && T && T.key === o.tier && o.n14Offer === n14Quote(T, S.buy);
    S.buy.tSeen = !!(same && o.tSeen); S.buy.tOk = !!(same && o.tSeen && o.tOk);
    if (n14SameRules(n14Reads.review, ev)) {
      S.buy.tSeen = true;
      if (!S.session) S.buy.n14ReadOnce = n14Reads.review;
    }
    n14Reads.review = null;
    S.buy.n14OptOut = !!o.n14OptOut; S.coNote = "";
    var b = S.buy, lo = lastOrder(ev.id), start = Date.now();
    var check = lo && S.p14Ok !== lo.no && Number(lo.end) - start > 20e3 && !n14Pending(ev.id) && n14Buyer(lo);
    if (check && T && lo.tier === T.key && Number(lo.tq) === b.tq) b.n14Checking = lo.no;
    var l = openLayer("checkout"); evReload();
    if (check) orderStatus(ev.id).then(checked, function () { checked(null); });
    function checked(order) {
      if (S.buy !== b) return;
      var pending = b.n14Checking;
      b.n14Checking = null;
      var end = order && order.holdLeft !== undefined ? Math.min(Number(lo.end), start + n14Count(order.holdLeft)) : Number(lo.end);
      if (order && order.paid === false && !order.payFailed && !order.expired && !order.cancelled && !order.canceled &&
          !order.dup && !order.late && !/^(expired|cancelled|canceled|failed|refunded)$/i.test(order.status || "") &&
          end - Date.now() > 20000 && n14CurrentSession() && n14SameOrder(lo)) {
        S.n14HoldNo = lo.no; S.n14HoldEnd = end; S.p14Ok = lo.no;
      } else if (pending) {
        n14Review(b); b.n14OptOut = true;
      }
      if (o14On()) o14Sync(true);
    }
    if (!S.session) ensureSession().then(function (ok) { if (ok && o14On() && S.layers[S.layers.length - 1] === "checkout" && !o14Busy()) renderLayer("checkout"); });
    return l;
  }
  function o14Tier() { var b = S.buy || {}, ev = buyEvent(b.evId) || buyEv(); return ev && (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0] || null; }
  function o14Name(T) { return r14Tn(T.key, T.name); }
  function o14Sub(k) { return ({ vvip: o14L("一對一 60\u00a0秒", "1:1, 60\u00a0sec"), vip: o14L("散場擊掌", "High five"), ga: o14L("後區站立", "Standing") })[k] || ""; }
  function o14Spot(k) { return ({ vvip: o14L("舞台前方", "stage front"), vip: o14L("前區站立", "front area"), ga: o14L("後區站立", "back area") })[k] || ""; }
  function o14TiersHTML(ev, b) {
    t14Css();
    var options = (ev.tiers || []).map(function (t) { return { t: t, s: n14Supply(ev, t) }; });
    var ready = options.filter(function (o) { return o.s.cap > 0; });
    var tab = ready.find(function (o) { return b.tier === o.t.key; }) || ready[0];
    return options.map(function (o) {
      var t = o.t, s = o.s, on = !!s.cap && b.tier === t.key;
      var time = t.key === "vvip" ? o14L("15:40 前報到", "Arrive before 15:40") : o14L(c14Doors(t.key) + " 進場", "Doors " + c14Doors(t.key));
      var more = t.key === "vvip" ? o14L("一對一 60 秒（含約 10 秒換人）、看試音、特卡、海報、散場擊掌", "60 sec one-to-one (includes about 10 sec for changeover), soundcheck, special card, poster and high five") :
        t.key === "vip" ? o14L("特卡 2 張、散場擊掌", "2 special cards and high five") : "";
      var note = s.reason || (s.left <= 10 && !laState(ev).notOpen ? o14L("剩 " + s.left + " 張", s.left + " left") : "");
      var price = Number.isSafeInteger(Number(t.price)) && t.price > 0 ? nt(t.price) : "—";
      return '<button type="button" class="o14-t" role="radio" aria-checked="' + on + '" tabindex="' + (o === tab ? 0 : -1) +
        '" data-act="o14-tier" data-tier="' + esc(t.key) + '"' + (s.cap ? '' : ' disabled') + '>' +
        '<i class="rd" aria-hidden="true"></i><span class="n14-name">' + esc(o14Name(t)) + '</span><strong>' + price + '</strong>' +
        '<span class="n14-door">' + esc(time) + (t.key === "vvip" ? o14L(" · 舞台前方", " · Stage front") : "") + '</span>' +
        (t.key === "vvip" ? '<span class="n14-only">' + o14L("含編號典藏票與黑封", "Collector’s ticket with sleeve") + '</span>' : '') +
        (more ? '<span class="n14-plus">' + esc(more) + '</span>' : '') +
        (note ? '<em>' + esc(note) + '</em>' : '') + '</button>';
    }).join("");
  }
  function o14QtyHTML(ev, T, b) {
    if (b.n14Checking) return '<span class="lb">' + o14L("確認保留張數中…", "Checking your hold…") + '</span>';
    var cap = o14Cap(ev, T), q = cap ? tQ(b, T) : 1, had = o14Mine(ev);
    var one = cap && Number(T.max) === 1;
    var note = one ? o14L("每帳號限 1 張", "1 per account") : o14L("每帳號共限 5 張", "Up to 5 per account");
    if (had && !one) note = o14L("已購 " + had + " 張，共限 5 張", had + " bought, limit 5");
    if (cap && b.cut === q) note = one && T.key === "vvip" ? o14L("1V1 每帳號限 1 張，已調整", "1V1 limit is 1 per account. Updated.") : o14L("已調整為可購張數，請確認", "Quantity reduced. Please check.");
    return '<span class="lb' + (b.cut === q ? ' w' : '') + '">' + esc(note) + '</span>' + (!cap ? "" :
      one ? '<b class="n">' + o14L("1 張", "1 ticket") + '</b>' :
      '<span class="st" role="group" aria-label="' + o14L("購買張數", "Ticket quantity") + '">' +
      '<button type="button" data-act="co-tq" data-d="-1" aria-label="' + o14L("減少一張", "Remove one") + '"' + (q <= 1 ? ' disabled' : '') + '>−</button>' +
      '<b class="n" aria-live="polite">' + q + '</b><button type="button" data-act="co-tq" data-d="1" aria-label="' + o14L("增加一張", "Add one") + '"' + (q >= cap ? ' disabled' : '') + '>＋</button></span>');
  }
  /* ---------- 12/23（CÉON「存進帳號」）：買票、收票填的真實姓名和手機跟著帳號（測試後台 m129 /account/profile 的 who） ----------
     手機上的 tk:nick、tk:phone 只是暫存。tk:who＝{ em 這支手機現在是誰的, q 改了還沒存上去的 }。
     改過 → 存上去；沒改 → 用帳號的。帳號裡沒有、手機有舊的 → 不偷偷上傳，等他自己改或按付款（畫面上寫了會存）才存。
     周邊的收件人可能是別人，不存進帳號。 */
  /* Do not overwrite a draft with a delayed profile response. A field which
     is only focused (including after sign-in) has not yet been edited. */
  function n14WasEdited(key) {
    return o14On() && S.buy.n14Edited && S.buy.n14Edited[key];
  }
  function n14RememberInput(target) {
    if (!target || !o14On() || !n14CurrentSession() || n14Reads.closing) return;
    var field = target.id === "tk-bnick" ? "name" : target.id === "tk-bph" ? "phone" : "";
    if (!field || !target.closest(".o14")) return;
    var seen = S.buy.n14Edited || (S.buy.n14Edited = {});
    seen[field] = true;
    S.buy.whoOpen = true;
    S.buy[field === "name" ? "nick" : "phone"] = target.value;
  }
  function n14SavedFields(raw) {
    var person = {}, n = raw && raw.name, p = raw && raw.phone;
    if (typeof n === "string" && !nickCheck(n).err) person.name = nickCheck(n).v;
    if (typeof p === "string" && !phoneCheck(p).err) person.phone = phoneCheck(p).v;
    return person;
  }
  function n14Identity(s) { return typeof s === "string" ? s.trim().toLowerCase() : ""; }
  function n14ProfileMatches(j, user) {
    return !!(j && j.ok === true && user && user === n14Identity(j.email));
  }
  var WHO = { busy: false, again: false, wait: [], sess: "", at: 0 };
  function whoGet() { try { return JSON.parse(lsGet("tk:who") || "null") || {}; } catch (e) { return {}; } }
  function whoSet(w) { lsSet("tk:who", w.em || w.q ? JSON.stringify(w) : null); }
  function whoSave(name, phone) {   /* 只收檢查過的；跟帳號裡一樣就不用再存 */
    if (C.demo || !S.session || n14Reads.closing || !n14CurrentSession() || !n14Identity(S.email)) return;
    var n = nickCheck(name), t = phoneCheck(phone), w = whoGet(), q = w.q || {}, sv = WHO.sv || {}, ch = false;
    if (n14Identity(q.em) !== n14Identity(S.email)) q = {};
    [["name", n], ["phone", t]].forEach(function (x) { var v = x[1].v; if (x[1].err || v === (q[x[0]] || sv[x[0]])) return; q[x[0]] = v; ch = true; });
    if (!ch) return;
    q.n = (q.n || 0) + 1; q.em = String(S.email || lsGet(K.email) || "").toLowerCase(); w.q = q; whoSet(w); whoSync();
  }
  function whoLocal(sv) {   /* 帳號裡的帶回這支手機；正在打字的、打錯還沒改好的那一格不動 */
    var b = S.buy, act = document.activeElement, put = function (id, v) {
      var e = $(id), key = id === "#tk-bnick" ? "name" : id === "#tk-bph" ? "phone" : "";
      if (!e || !v || e.value === v || key && n14WasEdited(key) || e.value && e.classList.contains("err")) return;
      if (e === act && !(key && o14On() && !e.value)) return;
      e.value = v; e.classList.remove("err");
    };
    if (sv.name) { lsSet("tk:nick", sv.name); if (b && !n14WasEdited("name")) b.nick = sv.name; }
    if (sv.phone) { lsSet("tk:phone", sv.phone); if (b && !n14WasEdited("phone")) b.phone = sv.phone; }
    meSet({ name: sv.name, phone: sv.phone });
    put("#tk-trn", sv.name); put("#tk-trp", sv.phone);
    put("#tk-bnick", sv.name); put("#tk-bph", sv.phone);
    var cw = $("#tk-cowho"), wh = o14On() && $(".o14 .wh");   /* 表格開著只填字，不收成卡片（收起來下面會往上跳，手指會點錯）；本來就收著的才換卡片上的字 */
    if (wh && cw && cw.hidden && !o14Busy()) wh.innerHTML = o14Who();
    if (wh && cw) n14RefreshStep();
  }
  function whoSync(cb) {
    var sess = S.session; if (C.demo || !sess) { if (cb) cb(!whoGet().q); return; }
    var user = n14Identity(S.email), version = n14Reads.account;
    if (cb) WHO.wait.push(cb); if (WHO.busy) { WHO.again = true; return; }
    WHO.busy = true; WHO.again = false; WHO.sess = sess; WHO.at = Date.now();
    var fin = function (ok) { WHO.busy = false; if ((ok || S.session !== sess) && WHO.again && S.session) return whoSync(); var w = WHO.wait; WHO.wait = []; w.forEach(function (f) { try { f(ok && !whoGet().q); } catch (e) {} }); };
    var same = function () { if (!n14Account(sess, version) || !n14CurrentSession() || user !== n14Identity(S.email)) throw new Error("changed"); };
    apiT("/account/profile", { session: sess }, 8000).then(function (j) {
      same();
      if (!n14ProfileMatches(j, user)) throw new Error("prof");
      var em = user, w = whoGet(), sv = n14SavedFields(j.p && j.p.who);
      if (w.em && w.em !== em) {   /* 這支手機換了一個人：上一個人的先收走，不混進來 */
        ["tk:nick", "tk:phone", "tk:me"].forEach(function (k) { lsSet(k, null); }); if (S.buy) { if (!n14WasEdited("name")) S.buy.nick = ""; if (!n14WasEdited("phone")) S.buy.phone = ""; } ["#tk-bnick", "#tk-bph", "#tk-trn", "#tk-trp"].forEach(function (i) { var e = $(i); if (e && !(i === "#tk-bnick" && n14WasEdited("name") || i === "#tk-bph" && n14WasEdited("phone"))) e.value = ""; });
      }
      if (w.q && n14Identity(w.q.em) !== user) delete w.q;
      w.em = em; whoSet(w); WHO.sv = sv;
      n14Reads.noAutofill = false;
      if (!w.q) { whoLocal(sv); return fin(true); }
      var qn = w.q.n, pt = n14SavedFields(w.q); if (!pt.name && !pt.phone) return fin(false);
      return apiT("/account/profile", { session: sess, op: "set", patch: { who: pt } }, 8000).then(function (r) {
        same();
        if (!r || r.ok !== true || ("email" in r && n14Identity(r.email) !== user) ||
            !r.p || !r.p.who) throw new Error("save");
        var saved = n14SavedFields(r.p.who);
        if (pt.name && saved.name !== pt.name || pt.phone && saved.phone !== pt.phone) throw new Error("save");
        WHO.sv = saved;
        var x = whoGet();
        if (x.q && x.q.n === qn && n14Identity(x.q.em) === user) {
          delete x.q; whoSet(x); whoLocal(saved);
        } else WHO.again = true;
        fin(true);
      });
    }).catch(function () { fin(false); });
  }
  function whoSoon() { if (S.session && (S.session !== WHO.sess || whoGet().q || Date.now() - WHO.at > 6e5)) whoSync(); }
  /* 登出前先存好；存不上去回 false，由登出那邊講清楚、再按一次才放行 */
  function whoFlush(cb) { if (!S.session && !C.demo) S.session = lsGet(K.sess); if (!S.session || !whoGet().q) return cb(true); whoSync(cb); }
  window.__tkWhoFlush = whoFlush;
  window.addEventListener("online", function () { if (whoGet().q) whoSoon(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) whoSoon(); });
  function o14Me() {
    var b = S.buy || {}, saved = n14UseSavedDetails();
    var nk = String(n14WasEdited("name") ? b.nick : b.nick || saved && (lsGet("tk:nick") || meGet().name) || "").trim();
    var ph = String(n14WasEdited("phone") ? b.phone : b.phone || saved && (lsGet("tk:phone") || meGet().phone) || "").trim();
    return { nk: nk, ph: ph, full: !!S.session && !b.whoOpen && !nickCheck(nk).err && !phoneCheck(ph).err };
  }
  function n14GoToDetails(submitted) {
    var L = layerEl("checkout"), name = L && L.querySelector("#tk-bnick"), phone = L && L.querySelector("#tk-bph");
    if (!name || !phone) return;
    if (n14Details()) {
      var receipt = L.querySelector(".o14 [data-o=b]");
      if (receipt) receipt.scrollIntoView({ block: "center" });
      return;
    }
    coWhoOpen();
    var field = nickCheck(name.value).err ? name : phone;
    if (submitted || name.value.trim() || n14WasEdited("name")) coCheck(name.id, true);
    if (submitted || phone.value.trim() || n14WasEdited("phone")) coCheck(phone.id, true);
    o14Jump(field);
  }
  function n14ResumeCheckout() {
    if (!S.session || !o14On() || S.layers[S.layers.length - 1] !== "checkout") return;
    renderLayer("checkout");
    var order = S.buy, account = n14Reads.account;
    requestAnimationFrame(function () {
      if (S.buy !== order || account !== n14Reads.account || S.layers[S.layers.length - 1] !== "checkout") return;
      n14GoToDetails();
    });
  }
  function o14Who() {   /* 購票人：沒登入先登入；填好的收成一張卡，要改再打開 */
    if (!S.session) return '<button type="button" class="o14-sec" data-act="o14-login">' + o14L("用 Email 驗證碼登入", "Sign in with an email code") + '</button>';
    var m = o14Me(), nk = m.nk, ph = m.ph, full = m.full;
    var f = '<label for="tk-bnick">' + o14L("真實姓名", "Real name") + '</label>' + nickInput("o14-in", nk) + '<label for="tk-bph">' + o14L("手機號碼", "Mobile number") + '</label>' + phoneInput().replace("tkb-in", "o14-in") + '<p class="ht">' + o14L("用來聯絡你和現場核對。會存進你的帳號，下次登入自動帶出來。", "For contact and checks at the door. Saved to your account, so it fills in next time you sign in.") + '</p>';
    return (full ? '<div class="tkc-who o14-card"><p><b>' + esc(nk) + '</b><span>' + esc(ph) + '</span></p></div>' : '') + '<div id="tk-cowho"' + (full ? ' hidden' : '') + '>' + f + '</div>' +
      '<div class="o14-mail"><p>' + o14L("門票寄到 ", "Tickets go to ") + '<b>' + esc(myEmail()) + '</b></p><p data-inv>' + o14L("電子發票也寄到這裡，<span>由主辦單位夏米爾企業社開立</span>", "Your e-invoice goes there too, <span>issued by the organiser, 夏米爾企業社</span>") + '</p></div>';
  }
  function o14AgreeHTML(b) {
    return '<button type="button" class="ck' + (b.tSeen && !b.tOk ? ' go' : '') + '" role="checkbox" aria-label="' + o14L("我已閱讀並同意購票須知", "I have read and agree to the ticket rules") + '" aria-checked="' + !!b.tOk + '" data-act="co-agree"><i aria-hidden="true"></i><span>' + o14L("我已閱讀並同意", "I agree to the") + '</span></button><button type="button" class="lk" data-act="o14-terms">' + o14L("購票須知", "ticket rules") + '</button>';
  }
  function n14Details() {
    var m = o14Me(), L = layerEl("checkout");
    var n = L && L.querySelector("#tk-bnick"), p = L && L.querySelector("#tk-bph");
    return !nickCheck(n ? n.value : m.nk).err && !phoneCheck(p ? p.value : m.ph).err;
  }
  function o14DockHTML(ev, T, b) {
    var st = laState(ev), supply = n14Supply(ev, T), valid = supply.cap > 0;
    var held = valid && o14HeldIs(ev, T, b), q = valid ? tQ(b, T) : 0;
    var note = "", act = "", label, meta = "", countdown = false;
    if (n14Pending(ev.id)) {
      note = o14L("上筆付款已送出，請先查看結果", "Check your previous payment before paying again.");
      act = "n14-check"; label = o14L("查詢付款結果", "Check payment");
    } else if (b.n14Closed) {
      label = o14L("活動已結束", "Event ended");
    } else if (b.n14Checking) {
      label = o14L("正在確認訂單…", "Checking your order…");
    } else if (b.n14Releasing) {
      label = b.n14RefreshingHold ? o14L("正在更新票況…", "Refreshing…") : o14L("正在取消保留…", "Releasing tickets…");
    } else if (b.n14ReleaseNote) {
      note = b.n14ReleaseNote;
      label = o14L("更新票況", "Refresh availability"); act = "n14-release-check";
    } else if (n14BuyBlock()) {
      note = n14BuyBlock();
      var checking = n14EvState() === "loading" || !n14EvState() && S.session && !S.stale && !S.lastFetch;
      act = "n14-refresh"; label = checking ? o14L("確認中…", "Checking…") : o14L("重新整理票況", "Refresh availability");
    } else if (o14Full(ev)) {
      note = o14L("已達每個帳號 5 張上限", "You have reached the 5-ticket limit");
      act = "open-wallet"; label = o14L("看我的票", "My tickets");
    } else if (st.soldOut) {
      label = o14L("已售完", "Sold out");
    } else if (st.notOpen) {
      var ready = valid && S.session && n14Details() && b.tSeen && b.tOk;
      var missing = [];
      if (!S.session) missing.push(o14L("登入", "sign in"));
      if (!n14Details()) missing.push(o14L("姓名和手機", "name and phone"));
      if (!b.tSeen || !b.tOk) missing.push(o14L("同意須知", "accept the rules"));
      note = ready ? o14L("已準備好，開賣時請按下方按鈕", "Ready. Tap below when sales open.") :
        valid && missing.length ? o14L("還差", "Still needed") + (sxEN() ? " · " : "　") + missing.join(sxEN() ? ", " : "、") :
        saleAt14() ? saleShort(sxEN()) : o14L("開賣時間待公布，可先準備資料", "Sale date coming soon. Prepare your details now.");
      countdown = !!saleAt14(); label = o14L("尚未開賣", "Not on sale yet");
    } else if (!valid) {
      var alt = (ev.tiers || []).some(function (t) { return o14Cap(ev, t); });
      if (T) note = o14Name(T) + " · " + supply.reason;
      if (T && alt) { act = "o14-choose"; label = o14L("改選其他票種", "Choose another ticket"); }
      else {
        label = alt ? o14L("請選擇票種", "Choose a ticket") : o14L("暫無可購票券", "No tickets available");
        if (!alt && !note) note = o14L("票況會自動更新", "Availability updates automatically");
      }
    } else {
      act = "co-pay";
      meta = '<span class="n14-total">' + esc(sxEN() ? o14Name(T).replace(/ Standing$/, "") : o14Name(T)) + " × " + q + '</span><b>' + nt(coTotal(ev, T, b)) + '</b>';
      if (!S.session) label = o14L("登入購票", "Sign in");
      else if (!n14Details()) label = o14L("填寫購票資料", "Add your details");
      else if (!b.tSeen) label = o14L("閱讀購票須知", "Read ticket rules");
      else if (!b.tOk) {
        note = b.n14PriceChanged ? o14L("票價已變動，請確認金額並重新同意", "Price changed. Check total and agree again.") :
          b.cut && T.key === "vvip" ? o14L("1V1 限 1 張，請重新同意", "1V1 limit is 1. Please agree again.") :
          b.cut ? o14L("已減為 " + q + " 張，請確認金額並重新同意", "Reduced to " + q + ". Check total and agree again.") :
          b.again ? o14L("請核對票種、張數與金額，再勾選同意", "Check the ticket, quantity and total before agreeing again.") : "";
        label = o14L("前往勾選同意", "Go to checkbox");
      }
      else if (b.n14Previous && (unGet(myEmail()) || {}).no === b.n14Previous) {
        note = o14L("付款頁已失效。先查上一筆，已付款就直接取票。", "This payment session ended. We’ll check the previous order before opening a new one.");
        label = o14L("查單並繼續", "Check order");
      } else if (held) {
        note = o14L("已為你保留至 ", "Held until ") + hm(new Date(held.end).toISOString()) + o14L("", " (Taipei)");
        label = o14L("繼續付款", "Continue payment");
      } else {
        note = o14L("保留後請在 10 分鐘內完成信用卡付款", "Pay by card within 10 minutes of your hold.");
        label = o14L("保留並填卡", "Hold & enter card");
      }
    }
    return (note ? '<p class="ht' + (b.n14ReleaseNote ? ' n14-hold-issue" role="alert' : '') + '">' + esc(note) + '</p>' : '') +
      '<button type="button" class="o14-pay"' + (act ? ' data-act="' + act + '"' : ' disabled') + '>' +
      (meta ? '<span class="n14-cost">' + meta + '</span>' : "") + (act === "co-pay" ? n14Stamp() : "") +
      (countdown ? cdHTML("cd") : '<span class="n14-next">' + esc(label) + '</span>') + '</button>';
  }
  /* A blur can happen between pointerdown and click. Do not replace the button
     when only the displayed next step changes after completing a text field. */
  function n14RefreshStep() {
    if (!o14On() || o14Busy()) return;
    var l = layerEl("checkout"), box = l && l.querySelector('.o14 [data-o="d"]');
    var t = o14Tier(), ev = buyEvent(S.buy.evId);
    if (!t || !ev || !box) return;
    if (!box.querySelector('[data-act="co-pay"]')) {
      if (laState(ev).notOpen) {
        var hint = box.querySelector('.ht'), draft = document.createElement('div');
        draft.innerHTML = o14DockHTML(ev,t,S.buy);
        var nextHint = draft.querySelector('.ht');
        if (hint && nextHint) hint.textContent = nextHint.textContent;
        else if (hint) hint.remove();
        else if (nextHint) box.prepend(nextHint);
        box.__h = null;
      }
      return;
    }
    var markup = o14DockHTML(ev, t, S.buy);
    if (box.__h === markup) return;
    var next = document.createElement("div");
    next.innerHTML = markup;
    var pay = next.querySelector('[data-act="co-pay"]');
    if (!pay) return;
    var oldNote = box.querySelector(".ht"), newNote = next.querySelector(".ht");
    if (oldNote) oldNote.remove();
    if (newNote) box.prepend(newNote);
    box.querySelector(".n14-next").textContent = pay.querySelector(".n14-next").textContent;
    box.__h = markup;
  }
  document.addEventListener("input", function (e) {
    if (e.target && /^(tk-bnick|tk-bph)$/.test(e.target.id) && o14On() && !e.isComposing) n14RefreshStep();
  });
  function o14Hint(tx) { var d = document.querySelector('.tk-layer[data-layer=checkout] .o14 [data-o="d"]'), p = d && d.querySelector(".ht"); if (!p) return; msg("#tk-bmsg", ""); d.__h = null; p.textContent = tx; }   /* 按下去之後，按鈕上面那行換成現在在做什麼；失敗時 o14Sync 會改回來 */
  function o14Up() {   /* 回到「選擇票種」 */
    var h = document.getElementById("o14-h"), sc = h && h.closest(".o14-sc"); if (!sc) return;
    var y = Math.max(0, sc.scrollTop + h.getBoundingClientRect().top - sc.getBoundingClientRect().top - 14); try { sc.scrollTo({ top: y, behavior: "smooth" }); } catch (e) { sc.scrollTop = y; }
  }
  function o14EvHTML(ev) { return '<div class="ev"><p><b>' + o14L("CHANCE 出道十年 首場演唱會", "CHANCE · First Solo Concert") + '</b><span>' + esc(o14L(md(ev.startAt), "Feb 14")) + o14L("（" + wk(ev.startAt).slice(-1) + "）", " · ") + esc(hm(ev.startAt)) + ' · NUZONE</span></p></div>'; }
  function o14HTML() {
    c14Css(); o14Css(); r14Css();
    var b = S.buy || {}, ev = buyEvent(b.evId) || buyEv(), T = o14Tier(), st = laState(ev), pre = st.notOpen && !st.soldOut;
    o14Fix(ev, T, b);
    return '<div class="o14"><header><button type="button" class="bk" data-act="back" aria-label="' + o14L("返回", "Back") + '"><i aria-hidden="true"></i></button><h1>' + (pre ? o14L("開賣前準備", "Get ready") : o14L("選票與結帳", "Tickets & checkout")) + '</h1><span></span></header><div class="o14-sc">' +
      o14EvHTML(ev) +
      '<div class="hd"><h2 id="o14-h">' + o14L("選擇票種", "Choose a ticket") + '</h2><span class="sd">' + o14L("全場站立，不選位", "All standing") + '</span></div>' +
      '<p class="n14-includes">' + o14L("每張票都含演出與全場大合照", "All tickets include the show and group photo.") + '</p>' +
      '<div class="tw"><button type="button" class="v3" data-act="o14-perks"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM4 10h16M10 4v16M15 4v16"/></svg><span>' + o14L("比較福利", "Compare") + '</span></button><button type="button" class="v3" data-act="o14-3d"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/></svg><span>' + o14L("3D 看場地", "3D venue") + '</span></button></div>' +
      n14GiftLink(ev, false) +
      '<div class="ts" role="radiogroup" aria-labelledby="o14-h" data-o="t">' + o14TiersHTML(ev, b) + '</div><div class="qt" data-o="q">' + o14QtyHTML(ev, T, b) + '</div>' +
      '<div class="hd"><h2>' + o14L("購票人", "Your details") + '</h2>' + (o14Me().full ? '<button type="button" class="lk" data-act="co-who" data-o="w">' + o14L("修改", "Edit") + '</button>' : '') + '</div><div class="wh">' + o14Who() + '</div>' +
      '<div data-o="b">' + r14BuyHTML(ev, T, b) + '</div><div class="ag" data-o="a">' + o14AgreeHTML(b) + '</div></div>' +
      '<footer>' + (S.coNote ? '<p class="cx9-backnote o14-nt" role="status">' + esc(S.coNote.replace("「前往付款」", "「保留並填卡」")) + '</p>' : '') + '<div class="tk-msg" id="tk-bmsg" role="alert"></div><div data-o="d" aria-live="polite" aria-atomic="true">' + o14DockHTML(ev, T, b) + '</div></footer></div>';
  }
  function o14Sync(quiet) {
    if (v3dEl) n14VenueSync(false);
    var L = layerEl("checkout"), b = S.buy, ev = b && buyEvent(b.evId), T = o14Tier(); if (!L || !ev || !L.querySelector(".o14") || o14Busy()) return false;
    var put = function (k, h) { var e = L.querySelector('[data-o="' + k + '"]'); if (!e || e.__h === h) return; var a = document.activeElement, f = a && e.contains(a) ? [a.getAttribute("data-act"), a.getAttribute("data-tier"), a.getAttribute("data-d")] : null; e.__h = h; e.innerHTML = h;
      if (f && f[0]) { var n = Array.prototype.filter.call(e.querySelectorAll('[data-act="' + f[0] + '"]'), function (x) { return x.getAttribute("data-tier") === f[1] && x.getAttribute("data-d") === f[2] && !x.disabled; })[0]; if (n) try { n.focus({ preventScroll: true }); } catch (e2) {} } };
    o14Fix(ev, T, b);
    put("t", o14TiersHTML(ev, b)); put("q", o14QtyHTML(ev, T, b)); put("b", r14BuyHTML(ev, T, b)); put("a", o14AgreeHTML(b)); put("d", o14DockHTML(ev, T, b));
    var st = laState(ev), h1 = L.querySelector(".o14 h1"), tx = st.notOpen && !st.soldOut ? o14L("開賣前準備", "Get ready") : o14L("選票與結帳", "Tickets & checkout"); if (h1 && h1.textContent !== tx) h1.textContent = tx;
    if (!quiet) { msg("#tk-bmsg", ""); var nt0 = L.querySelector(".o14-nt"); if (nt0) nt0.remove(); S.coNote = ""; S.o14Wait = null; }
    if (S.o14Wait && T && S.o14Wait === T.key && T.free > 0 && o14Cap(ev,T) > 0 && !n14BuyBlock()) {
      S.o14Wait = null; msg("#tk-bmsg", o14L("票況已更新，請重新確認張數與金額。", "Availability updated. Check the quantity and total again."), true); hap([20, 40, 20]);
    }
    o14Keep(); evWatch(); return true;
  }
  function n14Refusal(j, b) {
    var t = o14Tier(), left = j.remaining == null ? NaN : Number(j.remaining);
    b.n14OptOut = true;
    n14Review(b);
    S.p14Ok = null;
    if (j.error === "soldout") return o14L("已售完", "Sold out");
    if (j.error === "stock" && t && Number.isSafeInteger(left) && left > 0 && left < b.tq) {
      t.free = left;
      return o14L("現在只剩 " + left + " 張可以買，請確認數量後再繼續。","Only " + left + " left. Please check the new quantity.");
    }
    if (j.error === "held") return o14L("這些票都有人在付款，請稍後再試。", "These tickets are being paid for. Try again shortly.");
    if (j.error === "event_ended") {
      var ev = buyEvent(b.evId);
      if (ev && ev.tiers) ev.tiers.forEach(function (tier) { tier.onSale = false; });
      b.n14Closed = true;
      return o14L("這場活動已經結束，無法購票。", "This event has ended. Ticket sales are closed.");
    }
    if (j.error === "not_on_sale") {
      if (t) t.onSale = false;
      if (j.early) return o14L("這個票種尚未開賣，請確認開賣時間。", "This ticket is not on sale yet. Check the sale time.");
      return o14L("這個票種已暫停販售，請選其他票種。", "Sales paused. Please choose another ticket.");
    }
    if (j.error === "stock" && t && Number.isSafeInteger(left) && left >= 0 && left < b.tq) t.free = left;
    // An account cap is not stock. Re-read this buyer’s purchases and transfers.
    if (j.error === "limit") n14Fresh(true);
    return j.error === "limit" ?
      o14L("已超過可購張數，請重新確認。", "Please review your ticket limit.") :
      o14L("可購張數已變更，請重新確認。", "Availability changed. Please review your tickets.");
  }
  function o14Bad(m) {   /* 後台說賣完：列表馬上標「已售完」、取消選取（後台的剩餘張數最多晚 5 秒，之後再抓一次） */
    var b = S.buy, T = o14Tier(), s = String(m || ""), n;
    if (T && /已完售|已售完|已經賣完了|sold out/i.test(s)) {
      T.left = T.free = 0;
      n14Review(b); o14Sync(true);
      var ev = buyEvent(b.evId), alt = ev && (ev.tiers || []).some(function (item) { return o14Cap(ev,item) > 0; });
      msg("#tk-bmsg", o14Name(T) + o14L("剛售完。"," just sold out. ") +
        (alt ? o14L("請改選其他票種。","Choose another ticket.") :
          o14L("目前沒有可購票券。","No tickets are available right now.")));
      o14Up();
    } else if (T && (n = /現在只剩 (\d+) 張可以買|^Only (\d+) /.exec(s))) {
      n = Number(n[1] || n[2]); T.free = n; n14Review(b); o14Sync(true);
      msg("#tk-bmsg", o14L(o14Name(T) + "目前可買 " + n + " 張，請核對張數與金額再同意。",
        "Only " + n + " " + o14Name(T) + " left. Check the new quantity and total before agreeing."));
    } else {
      var held = T && /都有人在付款|are being paid for/.test(s);
      if (held) { T.free = 0; S.o14Wait = T.key; n14Review(b); }
      o14Sync(true);
      if (held) o14Up();
    }
    setTimeout(function () { if (S.buy === b && S.layers.indexOf("checkout") >= 0) evReload(); }, 5200);
  }
  function o14Tap(k) {
    var b = S.buy;
    if (!o14On() || o14Busy()) return;
    var ev = buyEvent(b.evId), t = ev && (ev.tiers || []).find(function (x) { return x.key === k; });
    if (!t || !o14Cap(ev, t)) { o14Sync(true); return; }
    if (b.tier !== k) {
      b.n14Checking = null;
      n14Review(b); b.tier = S.buySel = k; b.cut = 0; b.n14PriceChanged = false;
    }
    hap(6); o14Sync();
    var box = layerEl("checkout"), qty = box && box.querySelector(".o14 .qt"), sc = box && box.querySelector(".o14-sc");
    /* Only bring the quantity stepper into view. Never hide a ticket while browsing. */
    if (qty && sc && qty.getBoundingClientRect().bottom > sc.getBoundingClientRect().bottom) {
      var selected = box.querySelector('.o14-t[aria-checked="true"]');
      var shift = qty.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom + 8;
      var ceiling = selected ? selected.getBoundingClientRect().top - sc.getBoundingClientRect().top - 6 : 0;
      sc.scrollTop += Math.max(0, Math.min(shift, ceiling));
    }
  }
  document.addEventListener("keydown", function (e) {
    if (!o14On() || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || !e.target.closest ||
        !e.target.closest(".o14 .o14-t") || !/^(ArrowDown|ArrowRight|ArrowUp|ArrowLeft|Home|End)$/.test(e.key)) return;
    var l = layerEl("checkout"), a = Array.from(l.querySelectorAll(".o14-t:not(:disabled)"));
    if (!a.length) return;
    e.preventDefault();
    var i = e.key === "Home" ? 0 : e.key === "End" ? a.length - 1 :
      (a.indexOf(e.target) + (/Up|Left/.test(e.key) ? -1 : 1) + a.length) % a.length;
    o14Tap(a[i].dataset.tier);
    var on = l.querySelector('.o14-t[aria-checked="true"]');
    if (on) on.focus();
  });
  /* ---------- 12/23（CÉON「放進測試站」）：3D 看場地（Codex 設計）。venue3d-0214.html 按了才載入，疊在選票頁上面；只看場地，不碰保留和付款 ---------- */
  var v3dEl = null;
  /* Only ticket attributes make the trip to the same-origin venue.
     Preserve the exact reason an option is unavailable, including active holds. */
  function n14Venue(ev) {
    return { en: sxEN() ? 1 : 0, z: (ev && ev.tiers || []).map(function (t) {
      var supply = n14Supply(ev, t);
      return { k: t.key, n: o14L(t.name, { vvip:"1V1", vip:"Front", ga:"Back" }[t.key] || t.name),
        p: Number(t.price), c: t.cap, u: C14.tbd[t.key] ? 1 : 0, t: c14Doors(t.key), b: o14Sub(t.key),
        o: supply.cap > 0 ? 0 : 1, r: supply.reason, d: supply.short };
    }) };
  }
  function n14VenueSync(force) {
    if (!v3dEl || !v3dEl.classList.contains("on")) return;
    var b = S.buy, ev = b && b === v3dEl.__buyer && buyEvent(b.evId);
    var q = n14Venue(ev), key = JSON.stringify(q);
    if (!force && v3dEl.__key === key) return;
    try {
      v3dEl.querySelector("iframe").contentWindow.postMessage({ v3d:"stock", z:q.z }, location.origin);
      v3dEl.__key = key;
    } catch (e) {}
  }
  function v3dOpen() {
    var b = S.buy, ev = b && (buyEvent(b.evId) || buyEv()); if (v3dEl || !ev || !o14On() || o14Busy()) return;
    var q = n14Venue(ev);
    var e = v3dEl = document.createElement("div"); e.className = "v3d"; e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.setAttribute("aria-label", o14L("3D 看場地", "3D venue"));
    e.innerHTML = '<div class="v3d-w"><p role="status">' + o14L("載入中…", "Loading…") + '</p><button type="button">' + o14L("回到選票", "Back to tickets") + '</button></div><iframe title="' + o14L("3D 看場地", "3D venue") + '"></iframe>';
    var f = e.querySelector("iframe"), bad = function () { if (v3dEl === e && !e.classList.contains("on")) e.querySelector("p").textContent = o14L("3D 場地現在打不開，不影響買票。", "The 3D view can’t open right now. You can still buy tickets."); };
    e.querySelector("button").addEventListener("click", function () { v3dClose(); });
    e.addEventListener("keydown", function (v) { if (v.key === "Escape") { v.stopPropagation(); v3dClose(); } });
    f.addEventListener("load", bad); setTimeout(bad, 10000);
    e.__buyer = b; e.__key = JSON.stringify(q);
    f.src = "venue3d-0214.html?v=11a#" + encodeURIComponent(JSON.stringify(q));
    document.body.appendChild(e); hap(6);
    hPush({ v3d: 1 });   /* 自己佔一筆瀏覽紀錄（層數不變）→ 手機的「上一頁」只關 3D，選票頁還在 */
  }
  function v3dClose(pop) {   // pop＝手機「上一頁」叫的（那一筆紀錄已經退掉了）
    var e = v3dEl; if (!e) return; v3dEl = null; e.remove(); if (!pop) { S.selfBack = Date.now(); try { history.back(); } catch (x) {} }
    var b = document.querySelector('.tk-layer[data-layer=checkout] [data-act="o14-3d"]'); if (b) try { b.focus({ preventScroll: true }); } catch (x) {}
  }
  window.addEventListener("message", function (e) {
    var f = v3dEl && v3dEl.querySelector("iframe"), m = e.data && e.data.v3d; if (!f || !m || e.origin !== location.origin || e.source !== f.contentWindow) return;
    if (m === "ready") { v3dEl.classList.add("on"); n14VenueSync(false); try { f.focus({ preventScroll: true }); } catch (x) {} return; }
    if (m === "pick") {
      var b = S.buy, ev = b && b === v3dEl.__buyer && buyEvent(b.evId);
      if (!ev || !o14On()) { v3dClose(); return; }
      var t = (ev.tiers || []).find(function (x) { return x.key === e.data.key; });
      if (!t || !o14Cap(ev,t) || o14Busy() || e.data.price !== Number(t.price)) {
        n14VenueSync(true); return;
      }
      o14Tap(t.key);
    }
    if (m === "pick" || m === "close") v3dClose();
  });
  function o14Light() { var x = sheetEl && sheetEl.querySelector(".tk-box"); if (x) { x.classList.add("o14-box"); x.scrollTop = 0; } }
  /* Consent is explicit and scoped to this account, rules version, ticket and
     quote. Closing / escaping records a visit only. Never submit from here. */
  function o14Terms(ask) {
    var b = S.buy, offer = b && b.n14Offer, note = b && { event:b.evId, version:R14.v,
      en:sxEN(), identity:n14Reads.account, until:0 };
    var consent = !!(b && o14On() && offer && !b.tOk);
    var page = r14Open(R14, false, b ? function () {
      if (S.buy !== b || !o14On() || note.identity !== n14Reads.account) return;
      var ev = buyEvent(b.evId), tier = o14Tier();
      if (note.version === R14.v && note.en === sxEN()) b.tSeen = true;
      // The five-minute handover starts when the buyer explicitly agrees.
      // Reading the rules is not timed. Revalidate the live quote before checking the box.
      if (consent && page && page.__read) note.until = performance.now() + 300000;
      if (consent && page && page.__read && n14SameRules(note, ev) &&
          !b.tOk && !o14Busy() && !b.n14Checking && tier && o14Cap(ev, tier) >= Number(b.tq || 1) &&
          offer === b.n14Offer && offer === n14Quote(tier, b)) {
        coAgreeTap();
      } else o14Sync(true);
      o14Keep();
      var a = ask && document.querySelector(".o14 .ag");
      if (a) try { a.querySelector(".ck").focus({ preventScroll:true }); a.scrollIntoView({block:b.tOk ? "end" : "center",behavior:REDUCED ? "auto" : "smooth"}); } catch (x) {}
    } : null, consent);
  }
  function o14Perks() {   /* 比較票種：整頁一張表，三種票並排，可以直接選 */
    var ev = buyEvent((S.buy || {}).evId) || buyEv(); if (!ev || !o14On() || o14Busy()) return; o14Css(); r14Css();
    var ts = ev.tiers || [], cell = function (v) { return v === 1 ? '<td><i class="y" role="img" aria-label="' + o14L("有", "Yes") + '">✓</i></td>' : v ? '<td>' + esc(o14L(v[0], v[1])) + '</td>' : '<td><i class="n" role="img" aria-label="' + o14L("沒有", "No") + '">—</i></td>'; };
    var row = function (h, g) { return '<tr><th scope="row">' + esc(h) + '</th>' + ts.map(g).join("") + '</tr>'; };
    var e = r14Page(o14L("比較票種", "Compare tickets"), '<table class="c14-cmp" lang="' + (sxEN() ? "en" : "zh-Hant") + '"><thead><tr><th scope="col" class="n14-unit">' + o14L("票價", "Price") + '<span>NT$</span></th>' + ts.map(function (t) { return '<th scope="col"><b>' + esc(o14Name(t).replace(/ Standing$/, "")) + '</b><span>' + nt(t.price).replace(/^NT\$\s*/, "") + '</span></th>'; }).join("") + '</tr></thead><tbody>' +
      row(o14L("到場", "Arrival"), function (t) { return '<td>' + esc(t.key === "vvip" ? o14L("15:40 前報到", "by 15:40") : c14Doors(t.key)) + '</td>'; }) +
      row(o14L("站的位置", "Position"), function (t) { return '<td>' + esc(o14L(o14Spot(t.key), ({ vvip: "By stage", vip: "Front", ga: "Back" })[t.key] || o14Spot(t.key))) + '</td>'; }) +
      C14.tab.map(function (r) { return row(o14L(r[0], r[1]), function (t) { return cell(r[2][t.key]); }); }).join("") +
      row(o14L("總名額", "Capacity"), function (t) { return '<td>' + esc(C14.tbd[t.key] ? o14L("待定", "TBA") : o14L(t.cap + " 張", String(t.cap))) + '</td>'; }) +
      '<tr class="pk"><th scope="row">' + o14L("選這一種", "Choose") + '</th>' + ts.map(function (t) { var no = n14Supply(ev, t).short; return '<td><button type="button" data-k="' + esc(t.key) + '" aria-label="' + esc(no || o14L("選", "Choose ") + o14Name(t)) + '"' + (no ? ' disabled' : '') + '>' + (no || o14L("選擇", "Choose")) + '</button></td>'; }).join("") + '</tr></tbody></table>' +
      '<p class="c14-cn">' + o14L("一對一 15:50 開始，可以和成晞拍照、簽名、聊天、握手。每人 60 秒，含換人約 10 秒。", "1V1 sessions start at 15:50. Take a photo, get an autograph, chat or shake hands with Chance. Each turn lasts 60 seconds, including about 10 seconds for the changeover.") + '</p><p class="c14-cn">' + o14L("全場站立，不選位，同一區先到先站。", "All standing, no seats. First come, first served in each area.") + '</p>',
      '<button type="button" class="go" data-r14>' + o14L("回到選票", "Back to tickets") + '</button>');
    e.addEventListener("click", function (v) { var k = v.target.closest("[data-k]"); if (!k || k.disabled) return; o14Tap(k.getAttribute("data-k")); r14Shut(); });
  }
  document.addEventListener("focusout", function (e) {   /* 姓名、手機填對就先記住：開賣前填好，開賣時不用再打一次 */
    if (n14Reads.closing || !n14CurrentSession()) return;
    var id = e.target && e.target.id; if ((id !== "tk-bnick" && id !== "tk-bph") || !o14On() || !S.session) return;
    var v = String(e.target.value || ""), r = id === "tk-bnick" ? nickCheck(v) : phoneCheck(v); if (r.err) return;
    if (id === "tk-bnick") { S.buy.nick = r.v; lsSet("tk:nick", r.v); } else { S.buy.phone = r.v; lsSet("tk:phone", r.v); meSet({ phone: r.v }); }
    whoSave(id === "tk-bnick" ? r.v : "", id === "tk-bph" ? r.v : ""); n14RefreshStep();
  });
  /* 12/23（CÉON iPhone「兩個都點不進去」）：捲動動畫跑到一半就放游標，iPhone 的觸控位置會跟畫面錯開，手指點不到輸入格。
     改成先一次捲到定位、再放游標；而且要在手指按下的當下就放，鍵盤才會自己出來。欄位停在上面，不會被鍵盤蓋住 */
  // A sheet can slide a different button under the same fingertip between taps.
  // Match only the transition at that point. Count steppers and keyboard activations normally.
  var n14CardAfter = 0;
  (function n14TapGuard() {
    var previous, entrances = ".n14-welcome button,.sv14 [data-act=open-buy],.n14-detail [data-act=c14-open]," +
      ".o14 [data-act=co-pay],.o14-box [data-sact=close],#tk-send2,#tk-send,.o14-box [data-otp=re],#r14 .go";
    window.addEventListener("click", function (e) {
      if (!e.isTrusted || e.detail < 1 || !e.target || !e.target.closest) return;
      var before = previous, btn = e.target.closest("button,a,[role=button],input,label"), time = performance.now();
      previous = null;
      if (before && time - before.time <= 330 && Math.abs(e.clientX - before.x) < 15 &&
          Math.abs(e.clientY - before.y) < 15 && btn && btn !== before.item) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (btn && btn.matches(".o14 [data-act=co-pay]")) n14CardAfter = time + 331;
      if (btn && btn.matches(entrances)) previous = { item: btn, time: time, x: e.clientX, y: e.clientY };
    }, true);
  })();
  /* The layout viewport can stay full-height under an iOS keyboard. Size
     only the open ticket surface to the visible area. Never inspect values
     in payment fields, change an iframe, or interfere with pinch zoom. */
  (function keepInputVisible() {
    var vv = window.visualViewport, panel, raf, settle, closing;
    if (!vv) return;
    function release() {
      if (!panel) return;
      panel.classList.remove("n14-typing");
      panel.style.removeProperty("--n14-visible");
      panel.style.removeProperty("--n14-hidden");
      panel = null;
    }
    function apply() {
      var el = document.activeElement;
      var host = el && el.matches("input,textarea,select,iframe,[contenteditable=true]") &&
        el.closest("#ecpg-sheet.ecpg-14, .tk-sheet.show .o14-box, .o14, .tk-layer[data-layer=wallet]");
      var room = Math.round(vv.height), y = Math.max(0, Math.round(vv.offsetTop));
      if (el && el.matches(".o14 [data-act=co-agree], .o14 .ck")) {
        release();
        var list = el.closest(".o14-sc"), row = el.closest("[data-o=a]") || el;
        if (!list || Math.abs(vv.scale - 1) > .05) return;
        var clipBox = list.getBoundingClientRect(), line = row.getBoundingClientRect();
        var below = Math.min(y + room, clipBox.bottom) - 8, above = Math.max(y, clipBox.top) + 8;
        if (line.height > below - above) line = el.getBoundingClientRect();
        if (line.top < above || line.bottom > below) list.scrollTop += Math.round((line.top + line.bottom - above - below) / 2);
        return;
      }
      if (!host || !room || Math.abs(vv.scale - 1) > .05 || innerHeight - room < 105) return release();
      if (host.classList.contains("o14-box")) host = host.closest(".tk-sheet");
      if (host !== panel) { release(); panel = host; }
      var inset = Math.max(0, innerHeight - room - y);
      panel.style.setProperty("--n14-visible", room + "px");
      panel.style.setProperty("--n14-hidden", inset + "px");
      panel.classList.add("n14-typing");
      var scroller = el.closest(".o14-sc,.o14-box,#ecpg-sheet,.tk-layer[data-layer=wallet]");
      if (!scroller) return;
      var field = el.getBoundingClientRect(), clip = scroller.getBoundingClientRect();
      var marker = $("#tk-test-banner"), safe = marker ? marker.getBoundingClientRect().bottom : 0;
      var top = Math.max(y, clip.top, safe) + 6, bottom = Math.min(y + room, clip.bottom) - 8;
      if (bottom <= top || !field.height) return;
      if (field.height > bottom - top) {
        if (field.top >= bottom || field.bottom <= top) scroller.scrollTop += field.top - top;
      } else if (field.top < top || field.bottom > bottom) {
        scroller.scrollTop += Math.round((field.top + field.bottom - top - bottom) / 2);
      }
    }
    function schedule() {
      cancelAnimationFrame(raf); raf = requestAnimationFrame(apply);
      clearTimeout(settle); settle = setTimeout(apply, 240);
    }
    function changed() {
      if (panel || document.activeElement && document.activeElement.matches("input,textarea,select,iframe,[contenteditable=true],.o14 [data-act=co-agree],.o14 .ck")) schedule();
    }
    vv.addEventListener("resize", changed);
    vv.addEventListener("scroll", changed);
    document.addEventListener("focusin", function () { clearTimeout(closing); changed(); }, true);
    document.addEventListener("focusout", function () {
      if (!panel) return;
      clearTimeout(closing); closing = setTimeout(schedule, 160);
    }, true);
    window.addEventListener("pagehide", function () {
      cancelAnimationFrame(raf); clearTimeout(settle); clearTimeout(closing); release();
    });
    window.addEventListener("pageshow", changed);
  })();
  function o14Jump(f) {
    var sc = f.closest(".o14-sc"); if (sc) sc.scrollTop += f.getBoundingClientRect().top - sc.getBoundingClientRect().top - 52;
    try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); }
  }
  function o14Css() {
    if (document.getElementById("o14-css")) return;
    var s = document.createElement("style"); s.id = "o14-css";
    s.textContent = '#tk-layers .tk-layer.o14-on{padding:0!important;overflow:hidden!important;background:var(--b14-bg)!important}\
.o14{--ink:var(--b14-ink);--soft:var(--b14-soft);--line:var(--b14-line);--gold:var(--b14-gold);--st:env(safe-area-inset-top);position:absolute;inset:0;display:flex;flex-direction:column;color:var(--ink);font:400 17px/1.45 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;letter-spacing:0;font-variant-numeric:tabular-nums}\
html:has(#tk-test-banner) .o14{--st:calc(env(safe-area-inset-top) + 40px)}\
.o14 :is(h1,h2,p){margin:0;color:inherit;font-family:inherit;letter-spacing:0}.o14 button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}.o14 button:focus-visible,.o14-box button:focus-visible{outline:3px solid #fff!important;outline-offset:2px!important}\
.o14 header{flex:none;display:grid;grid-template-columns:48px 1fr 48px;align-items:center;padding:calc(var(--st) + 6px) 8px 6px}.o14 header h1{font-size:19px;font-weight:700;text-align:center;color:var(--gold)}.o14 .bk{width:48px;height:48px;display:grid;place-items:center}.o14 .bk i{width:13px;height:13px;margin-left:5px;border:solid var(--ink);border-width:0 0 2.5px 2.5px;transform:rotate(45deg)}\
.o14-sc{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:4px 18px 20px}\
.o14 .ev{display:flex;align-items:center;gap:12px;margin-bottom:16px}.o14 .ev img{width:56px;height:62px;border-radius:10px;object-fit:cover;object-position:50% 12%}.o14 .ev p{min-width:0}.o14 .ev b{display:block;font-size:18px;font-weight:700}.o14 .ev span{color:var(--soft)}\
.o14 .hd{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px}.o14 .hd h2{font-size:20px;font-weight:700;color:var(--gold)}.o14 .lk{min-height:44px;color:var(--gold);font-weight:600;font-size:17px}\
.o14 .hd .sd{color:var(--soft);font-size:16px}.o14-mail p span{display:inline-block}.o14 .hp,.o14 footer .ht,.r14 .c14-cn,#p14-q p,.p14-note,.p14 .ds{text-wrap:balance}.o14 .hp,.o14 .ht,.o14 footer .tk-msg,#p14-q p,.p14-note,.ecpg-14 .ecpg-safe,.tk-sum-refund,.tk-sheet .o14-box .tk-hint,.o14 .ev p,.o14-t .tx span,.r14-n{word-break:keep-all;overflow-wrap:anywhere}.o14 .tw{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:2px 0 10px}\
.o14 .v3{display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:8px 10px;border-radius:14px;background:var(--b14-in);color:var(--b14-gold);box-shadow:inset 0 0 0 1px var(--b14-edge);font-weight:700;font-size:18px;text-align:left}.o14 .v3 svg{flex:none;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linejoin:round}\
.v3d{--st:env(safe-area-inset-top);position:fixed;inset:0;z-index:100010;padding:var(--st) 0 env(safe-area-inset-bottom);background:var(--b14-bg);color:var(--b14-ink);font:400 18px/1.5 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}html:has(#tk-test-banner) .v3d{--st:calc(env(safe-area-inset-top) + 40px)}.v3d iframe{display:block;width:100%;height:100%;border:0;opacity:0;pointer-events:none}.v3d.on iframe{opacity:1;pointer-events:auto}.v3d-w{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:0 24px;text-align:center}.v3d-w p{margin:0;color:inherit}.v3d-w button{min-height:52px;padding:0 24px;border:0;border-radius:14px;background:var(--b14-in);color:var(--b14-gold);box-shadow:inset 0 0 0 1px var(--b14-edge);font:700 18px/1.4 -apple-system,"PingFang TC",sans-serif;cursor:pointer}.v3d.on .v3d-w{visibility:hidden}\
.o14 .ts{display:grid;gap:8px}.o14 .o14-t{display:flex;flex-wrap:wrap;align-items:center;gap:3px 12px;width:100%;min-height:74px;padding:10px 14px;border:1px solid var(--b14-edge);border-radius:15px;background:var(--b14-pn);text-align:left}.o14 .o14-t[aria-checked=true]{border-color:var(--gold);background:var(--b14-on);box-shadow:inset 0 0 0 1px var(--gold)}.o14-t .rd{flex:none;display:grid;place-items:center;width:24px;height:24px;border:1.5px solid var(--soft);border-radius:50%}.o14-t[aria-checked=true] .rd{border-color:var(--gold);background:var(--gold)}.o14-t[aria-checked=true] .rd::after,.o14 .ck[aria-checked=true] i::after{content:"";width:6px;height:11px;margin-top:-3px;border:solid var(--b14-pn);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}\
.o14-t .tx{flex:1;min-width:0}.o14-t .tx b{display:block;font-size:19px;font-weight:700;color:var(--gold)}.o14-t .tx span{display:block;font-size:16px;color:var(--soft)}.o14-t .tx em{display:block;font-style:normal;font-size:16px;font-weight:700;color:var(--b14-red)}.o14-t strong{font-size:19px;font-weight:700;white-space:nowrap;color:var(--gold)}.o14-t .has{flex:0 0 100%;box-sizing:border-box;padding-left:36px;font-size:16px;line-height:1.5}.o14-t .has u,.o14 .lb u{text-decoration:none;white-space:nowrap}.o14 .o14-t[disabled]{background:var(--b14-in);opacity:1}.o14-t[disabled] :is(.tx b,strong){color:var(--soft)}\
.o14 .qt{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;margin-bottom:8px;border-bottom:1px solid var(--line)}.o14 .qt .lb{color:var(--soft)}.o14 .qt .lb.w{color:var(--b14-red);font-weight:600}.o14 .qt .n{min-width:44px;font-size:20px;font-weight:700;text-align:center;white-space:nowrap}.o14 .st{display:flex;align-items:center}.o14 .st button{width:46px;height:46px;border:1px solid var(--b14-edge);border-radius:50%;background:var(--b14-in);color:var(--gold);font-size:24px;line-height:1}.o14 .st button[disabled]{opacity:.4}\
.o14 .o14-card{display:block;margin:0;padding:12px 15px;border:0;border-radius:14px;background:var(--b14-pn)}.o14-card p{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:18px}.o14-card b{font-weight:700;color:var(--ink)}.o14 .o14-card p{align-items:baseline}.o14 .o14-card :is(b,span){font-size:18px;line-height:1.4;color:var(--ink)}.o14-mail{padding:10px 2px 4px;color:var(--soft);font-size:16px;line-height:1.55}.o14-mail b{font-weight:600;color:var(--ink);overflow-wrap:anywhere}\
.o14 .wh label{display:block;margin:8px 0 6px;font-weight:600}.o14 #tk-cowho[hidden]{display:none!important}#tk-layers .tk-layer .o14 .tk-in.o14-in{display:block;width:100%;height:52px;min-height:52px;margin:0;padding:0 14px;border:1px solid var(--b14-edge)!important;border-radius:12px;background:var(--b14-in)!important;color:var(--ink)!important;-webkit-text-fill-color:var(--ink);font-size:18px!important;text-align:left;box-shadow:none}.o14 .o14-in::placeholder{color:var(--b14-soft)!important;-webkit-text-fill-color:var(--b14-soft);opacity:.8}#tk-layers .o14 .tk-in.o14-in.err{border-color:var(--b14-red)!important}#tk-layers .o14 .tk-ferr{margin:6px 2px;color:var(--b14-red)!important;font-size:16px!important}.o14 .wh .ht{margin-top:8px;color:var(--soft);font-size:16px}\
.o14 .o14-sec{width:100%;min-height:52px;border-radius:14px;background:var(--b14-in);color:var(--b14-gold);box-shadow:inset 0 0 0 1px var(--b14-edge);font-weight:700;font-size:18px}\
.o14 .ag{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;margin-top:6px;padding-left:35px}.o14 .ck{display:flex;align-items:center;min-height:48px;margin-left:-35px;padding-left:35px}.o14 .ck i{position:absolute;left:0;top:11px;display:grid;place-items:center;width:25px;height:25px;border:1.5px solid var(--soft);border-radius:7px;background:var(--b14-in)}.o14 .ck[aria-checked=true] i{border-color:var(--gold);background:var(--gold)}.o14 .ck.go i{border:2px solid var(--gold);box-shadow:0 0 0 4px rgba(227,189,125,.3)}.o14 .ag .lk{text-decoration:underline;text-underline-offset:4px;font-size:18px}\
.o14 footer{flex:none;padding:12px 18px max(16px,env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--b14-in)}.tk-layer.ft-kb .o14 footer{display:none}.o14 footer .ht{margin-bottom:9px;color:var(--soft);font-size:16px;text-align:center}.o14 footer .tk-msg:not(:empty)+[data-o=d] .ht{display:none}\
#tk-layers .o14 .o14-pay{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:56px;border-radius:15px;background:var(--b14-go)!important;color:var(--b14-gt)!important;font-size:19px;font-weight:700}#tk-layers .o14 .o14-pay :is(span,b){color:inherit!important;font-weight:700}#tk-layers .o14 .o14-pay[disabled]:not(.pm-busy){background:var(--b14-off)!important;color:var(--soft)!important;opacity:1;cursor:default}#tk-layers .o14 .o14-pay.pm-busy{display:block;width:56px!important;height:56px;margin:0 auto;border-radius:50%!important;background:var(--b14-go)!important;color:var(--b14-gt)!important}\
#tk-layers .o14 #tk-bmsg{margin:0;padding:0;min-height:0;color:var(--b14-red)!important;font-size:17px;font-weight:600;line-height:1.5;text-align:center;background:none}#tk-layers .o14 #tk-bmsg:not(:empty){margin-bottom:8px}#tk-layers .o14 #tk-bmsg.ok{color:var(--gold)!important;-webkit-text-fill-color:var(--gold)!important}:is(.o14 .o14-pay,.ecpg-14 .ecpg-pay) .pm-spin{border-color:rgba(20,18,16,.25);border-top-color:var(--b14-gt)}:is(.o14 .o14-pay,.ecpg-14 .ecpg-pay) .pm-ck{color:var(--b14-gt)}#tk-layers .o14 .o14-nt{margin:0 0 10px;padding:10px 14px;border:0;border-radius:12px;background:var(--b14-on);color:var(--gold)!important;font-size:16px;line-height:1.5}\
.tk-sheet .tk-box.o14-box{background:var(--b14-pn)!important;color:var(--b14-ink)!important;border-color:var(--b14-edge)!important}.tk-sheet .o14-box :is(h3,h4,p,li,span,b,small,.pt,div){color:var(--b14-ink)!important;-webkit-text-fill-color:var(--b14-ink)}.tk-sheet .o14-box :is(h1,h2,h3,h4,.pt){color:var(--b14-gold)!important;-webkit-text-fill-color:var(--b14-gold)}.tk-sheet .o14-box .tk-eyebrow{display:none}.tk-sheet .o14-box h3{margin:4px 0 12px;font:700 23px/1.4 -apple-system,"PingFang TC",sans-serif;text-align:left}.tk-sheet .o14-box :is(li,p){font-size:17px!important;line-height:1.65}.tk-sheet .o14-box .pt{margin-top:20px;font:700 19px/1.4 -apple-system,"PingFang TC",sans-serif!important}.tk-sheet .o14-box .c14-must{border-color:var(--b14-red);background:var(--b14-rb)}.tk-sheet .o14-box .c14-must>p{color:var(--b14-red)!important;-webkit-text-fill-color:var(--b14-red)}\
.tk-sheet .o14-box .tk-hint{font-size:17px!important;text-align:left}.tk-sheet .o14-box .tk-in{min-height:52px;border:1px solid var(--b14-edge)!important;border-radius:12px;background:var(--b14-in)!important;color:var(--b14-ink)!important;-webkit-text-fill-color:var(--b14-ink);font-size:18px!important}.tk-sheet .o14-box .tk-in::placeholder{color:var(--b14-soft);-webkit-text-fill-color:var(--b14-soft);opacity:.8}.tk-sheet .o14-box .tk-msg{font-size:16px!important;word-break:keep-all;overflow-wrap:anywhere;color:var(--b14-red)!important;-webkit-text-fill-color:var(--b14-red)}.tk-sheet .o14-box .tk-msg.ok{color:var(--b14-soft)!important;-webkit-text-fill-color:var(--b14-soft)}.tk-sheet .o14-box .tk-btn.g{min-height:50px;border:1px solid var(--b14-edge);border-radius:15px;background:var(--b14-in)!important;color:var(--b14-gold)!important;-webkit-text-fill-color:var(--b14-gold);font-size:17px}.tk-sheet .o14-box section{padding:14px 0;border-top:1px solid var(--b14-line);text-align:left}.tk-sheet .o14-box h4{display:flex;justify-content:space-between;margin:0 0 2px;font:700 20px/1.4 -apple-system,"PingFang TC",sans-serif}.tk-sheet .o14-box section p{margin:0;color:var(--b14-soft)!important;-webkit-text-fill-color:var(--b14-soft)}.tk-sheet .o14-box section ul{margin:6px 0 0;padding-left:1.2em}.tk-sheet .o14-box small{display:block;font-size:16px;color:var(--b14-soft)!important;-webkit-text-fill-color:var(--b14-soft)}\
.tk-emfix{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.tk-emfix .tk-btn.s{margin:0;min-height:48px;padding:8px 6px;border-radius:15px;font-size:16px;line-height:1.3}.tk-sheet .o14-box .tk-emfix .tk-btn.s:not(.g){border:1px solid var(--b14-edge);background:var(--b14-in)!important;color:var(--b14-gold)!important;-webkit-text-fill-color:var(--b14-gold)}\
.tk-sheet .o14-box .tk-btn.p{min-height:54px;border:0;border-radius:15px;background:var(--b14-go)!important;color:var(--b14-gt)!important;-webkit-text-fill-color:var(--b14-gt);font-size:18px;font-weight:700}\
@media (max-width:380px){.o14-t .has{padding-left:33px}.o14 .o14-t{gap:2px 9px;padding-left:10px;padding-right:10px}.o14-t strong{font-size:18px}}@media (max-height:700px){.o14 .ev{margin-bottom:6px}.o14 .ev img{width:46px;height:50px}.o14 .o14-t{min-height:64px;padding-top:6px;padding-bottom:6px}.o14 .qt{min-height:56px;margin-bottom:2px}.o14 footer{padding-top:8px;padding-bottom:max(10px,env(safe-area-inset-bottom))}.o14 footer .ht{margin-bottom:6px}}';
    document.head.appendChild(s);
  }
  /* 入場票：一張票一個 QR；不印座位、不印編號 */
  /* ════════ R14 · 購票須知、這筆買的是、同意紀錄、朋友收票、付款畫面（Codex 設計，CÉON 12/23「照圖做」）════════
     須知全文只有一份原稿（rules-0214.py），前台和測試後台都從它產生。付款只換外觀和文字，刷卡流程還是 payNow → ecpgOpen。 */
  var R14 = {"v":"test-2","label":{"zh":"測試第 2 版","en":"Test version 2"},"notice":{"zh":"待定","en":"To be announced"},"sale":{"zh":"待定","en":"To be announced"},"zh":{"q":[["全場站立，不選位","同一區先到先站，晚到不保留位置",["依票種分批進場，不排序號。請不要替還沒進場的朋友佔位。","1V1 席站在舞台前方，不保證第一排。做完 1V1 可以留在場內等開演。","## 當天時間",["15:40","1V1 席進場，看最後 10 分鐘試音"],["15:50","1V1 開始"],["16:35","1V1 結束"],["17:00","前區進場"],["17:10","後區進場"],["17:45","演出開始"],["19:15","演出結束，1V1 席和前區散場擊掌"]]],["1V1 席請在 15:40 前到","因個人遲到錯過，不補做、不退差額",["先到先排，不用抽號碼。晚到請排到隊伍最後。","每人 60 秒，含換人約 10 秒，互動約 50 秒。可以拍照、簽名、聊天、握手，順序自己安排，時間到就換下一位。","1V1 在 16:35 結束。因個人遲到沒做到，還是可以憑票看演出。"]],["保留後有 10 分鐘付款","先鎖住名額才刷卡，沒鎖到就不刷卡",["只選票、還沒按「保留並填卡」，不會保留名額。","按下付款時，系統先鎖住你的名額，再向銀行刷卡。","銀行簡訊驗證時，名額最多再保留 15 分鐘。從按「保留並填卡」算起，合計最多 20 分鐘，以畫面上的時間為準。","超過時間還沒付款，名額會讓給下一位。","剩下的名額都有人在付款時，會暫時買不到，可以過幾分鐘再試。","關掉畫面不代表取消付款。離開後請到「我的票」看結果。"]],["不會自動換成別種票","付了款卻沒有名額，全額退款。結果沒出來前，請不要再付一次",["超過保留時間，銀行才回覆付款成功：同一種票還有名額，照常出票；名額不夠，不出票，全額退款，不收手續費。","看到刷卡失敗又收到銀行通知，請先到「我的票」看結果；還是不確定，寫信給我們查。","同一筆購票不小心付了兩次，只出一次票，多付的全額退回，不收手續費。","如果是另外再買的一筆，不算重複付款。請附上訂單資料，我們幫你核對。"]],["2/4（含）前可退票","手續費 10%。2/5 起不受理一般退換，可以轉讓。取消、改期等不是你造成的，全額退款",["## 2/4（含）前，每張退回",["1V1 席 NT$4,880","退 NT$4,392"],["前區 NT$2,880","退 NT$2,592"],["後區 NT$1,480","退 NT$1,332"],"寄信到 heartbeats0693@gmail.com，寫上購票 Email 和票號。以你寄出的時間為準，除了手續費，不收其他費用。","演出取消、改期、場地不能用，或其他不是你造成的原因，任何時候都全額退款。","主要演出者或主要內容有變動，我們會公告原因，並照規定辦理退費。","轉讓：到「我的票」送給朋友，朋友要在 2/14 14:45 前收下。只傳截圖不算轉讓。","收下後，你的 QR 會失效，朋友用自己的 QR 入場。收票不會重新計算退票期限。"]]],"more":[["三種票的內容和時間",["## 1V1 席 NT$4,880","15:40 前到，站在舞台前方，不保證第一排。最後 10 分鐘試音、1V1 每人 60 秒、特卡基本款、海報、散場擊掌、全場大合照。","## 前區 NT$2,880","17:00 進場，前區站立。特卡 2 張、散場擊掌、全場大合照。不含試音、1V1 和海報。","## 後區 NT$1,480","17:10 進場，後區站立。演出、全場大合照。不含試音、1V1、特卡、海報和散場擊掌。","特卡和海報當天在現場領。","每個帳號三種票合計最多買 5 張，1V1 席限 1 張。付款中的訂單、轉讓出去的票也算在內。","販售張數：1V1 席 40 張、前區 110 張，後區待定。"]],["資料填錯、沒收到票",["買票要先登入，請填真實姓名和手機號碼，用來聯絡你和現場核對。我們會存進你的帳號，下次登入自動帶出來。","買完後，票會在「我的票」，也會寄到購票 Email。沒收到信，請先看「我的票」和垃圾信件，不要再買一次。","姓名、手機或 Email 填錯，請寫信到 heartbeats0693@gmail.com，附上票號和要改的地方。","改資料不等於轉讓。要給朋友用，請用「我的票」的轉讓。"]],["當天怎麼入場",["地點：NUZONE（統創企業大樓 2F），臺北市大安區市民大道三段 198 號 2 樓。","出示「我的票」或門票信裡的 QR，一個 QR 一個人入場。掃完會換手環，請戴到散場。","手機打不開票時，請到現場服務處：購票人報姓名和手機後 4 碼，朋友轉讓的票報票號。","1V1 可以拍照。演出中能不能拍照、錄影，以現場公告為準。","需要輪椅或其他協助，請在購票前先寫信給我們。"]],["主辦單位和聯絡信箱",[["主辦單位","夏米爾企業社"],["統一編號","38472654"],["地址","臺北市中正區懷寧街 76 號"],["聯絡信箱","heartbeats0693@gmail.com"],"寫信請附票號，簡單說明問題。請不要寄完整卡號、安全碼或銀行驗證碼。"]]]},"en":{"q":[["All standing, no seats","First come, first served in each area. Late arrivals do not keep a place",["Entry is by ticket type, with no queue numbers. Please do not save places for friends who are not inside yet.","1V1 ticket holders stand in front of the stage. The first row is not guaranteed. You can stay inside after your one-to-one.","## On the day",["15:40","1V1 doors, last 10 minutes of soundcheck"],["15:50","One-to-one starts"],["16:35","One-to-one ends"],["17:00","Front doors"],["17:10","Back doors"],["17:45","Show starts"],["19:15","Show ends, then high-five for 1V1 and Front"]]],["1V1: arrive before 15:40","If you miss it by being late, it is not made up or partly refunded",["First come, first served, no number draw. If you are late, please join the end of the line.","60 seconds each: about 50 together and 10 to change over. Photo, autograph, chat or handshake, in the order you like.","One-to-one ends at 16:35. If you miss it by being late, your ticket still gets you into the show."]],["10 minutes to pay after holding","We lock your place before charging. No place, no charge",["Choosing a ticket does not hold it. Your place is held only after you tap \"Hold and pay\".","When you tap Pay, we lock your place first, then ask your bank to charge your card.","During your bank's check, your place is held for up to 15 more minutes, up to 20 minutes in total. Please follow the time on screen.","If you do not pay in time, the place goes to the next person.","When all remaining places are being paid for, please try again in a few minutes.","Closing the screen does not cancel a payment. Please check the result in My tickets."]],["We never switch your ticket type","If you paid but there is no place, you get a full refund. Please do not pay again before the result shows",["If your bank confirms after the hold ends: you get your ticket if that type still has enough places. If not, no ticket is issued and you get a full refund with no fee.","If the card failed but your bank sent a notice, please check My tickets first. If you are still not sure, email us.","If the same purchase is paid twice, you get the tickets once and the extra payment is refunded in full with no fee.","A separate purchase is not a double payment. Send us the order details and we will check."]],["Refunds until Feb 4 (inclusive)","10% fee. From Feb 5, no ordinary refunds or exchanges, but you can transfer. Full refund if we cancel or reschedule",["## Refund per ticket until Feb 4",["1V1 NT$4,880","NT$4,392 back"],["Front NT$2,880","NT$2,592 back"],["Back NT$1,480","NT$1,332 back"],"Email heartbeats0693@gmail.com with your purchase email and ticket number. The time you send it counts. There is no charge other than the fee.","If the show is cancelled or rescheduled, the venue cannot be used, or for any other reason that is not your fault, you get a full refund at any time.","If the main performer or main content changes, we will announce why and handle refunds under the applicable rules.","To transfer: send the ticket from My tickets. Your friend must accept before 14:45 on Feb 14. A screenshot is not a transfer.","After that your QR stops working and your friend uses their own. Accepting a ticket does not restart the refund period."]]],"more":[["What each ticket includes",["## 1V1 NT$4,880","Arrive before 15:40. In front of the stage, first row not guaranteed. Last 10 minutes of soundcheck, 60 seconds one-to-one, special card (standard), poster, high-five, group photo.","## Front NT$2,880","Doors 17:00, front area. 2 special cards, high-five, group photo. No soundcheck, one-to-one or poster.","## Back NT$1,480","Doors 17:10, back area. Show and group photo. No soundcheck, one-to-one, cards, poster or high-five.","Cards and posters are picked up at the venue.","Up to 5 tickets per account for all types together, and 1 for 1V1. Orders being paid and tickets you transferred also count.","On sale: 40 for 1V1, 110 for Front. Back is to be announced."]],["Wrong details or no ticket email",["Please sign in and use your real name and phone number. We use them to contact you and for checks at the door, and save them to your account so they fill in next time you sign in.","Your tickets are in My tickets and in your email. If you cannot find the email, check My tickets and spam first. Please do not buy again.","If your name, phone or email is wrong, write to heartbeats0693@gmail.com with your ticket number and what to change.","Changing details is not a transfer. To give a ticket to a friend, use Transfer in My tickets."]],["How to get in",["Venue: NUZONE (2F, Uni-Innovation Landmark), 2F, No. 198, Sec. 3, Civic Blvd., Da'an Dist., Taipei.","Show the QR in My tickets or your ticket email. One QR admits one person. You get a wristband; please wear it until the end.","If your phone cannot open the ticket, go to the help desk. Buyers give their name and the last 4 digits of their phone. For a transferred ticket, give the ticket number.","Photos are fine during one-to-one. Whether you can take photos or video during the show will be announced at the venue.","If you need wheelchair access or other help, please email us before you buy."]],["Organiser and contact",[["Organiser","夏米爾企業社"],["Tax ID","38472654"],["Address","No. 76, Huaining St., Zhongzheng Dist., Taipei"],["Email","heartbeats0693@gmail.com"],"Please include your ticket number. Never send your full card number, security code or bank code."]]]}};
  function r14Late() { return Date.now() >= Date.parse("2027-02-05T00:00:00+08:00"); }   /* 2/5 起：不能再顯示「可以退多少」 */
  function r14Fee(p) { return Math.round(Number(p || 0) * 0.1); }
  function r14Tn(k, zh) { return sxEN() ? { vvip: "1V1", vip: "Front Standing", ga: "Back Standing" }[k] || zh || "" : zh || ""; }   /* 跟後台、門票信的英文名一樣；只寫 Back 會像「返回」 */
  function r14KV(rows) { return '<dl class="r14-kv">' + rows.filter(Boolean).map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + r.slice(1).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</dd></div>'; }).join("") + '</dl>'; }
  function r14At(k) { return k === "vvip" ? [o14L("幾點到", "Arrive"), o14L("2/14 15:40 前報到", "Check in by 15:40, Feb 14"), o14L("17:45 開演", "Show 17:45")] : [o14L("幾點到", "Arrive"), o14L("2/14 " + c14Doors(k) + " 進場", "Feb 14, doors " + c14Doors(k)), o14L("17:45 開演", "Show 17:45")]; }
  function r14Pos(k) { return [o14L("位置", "Area"), { vvip: o14L("站在舞台前方，不保證第一排", "Standing in front of the stage, first row not guaranteed"), vip: o14L("前區站立，不選位", "Front area, standing"), ga: o14L("後區站立，不選位", "Back area, standing") }[k] || ""]; }
  function r14GiftNote() { return o14L("轉讓後能否領取典藏票，請先向主辦確認。", "Check with the organiser whether the collector’s ticket transfers with your admission."); }
  function r14Inc(k, q, gift) {
    var items = c14Perks(k);
    if (gift && k === "vvip") items[0] = r14GiftNote();
    return [q > 1 ? o14L("每張包含", "Each includes") : o14L("包含", "Includes")].concat(items);
  }
  function r14LateRow(k) { return k === "vvip" ? [o14L("遲到", "If late"), o14L("因個人遲到錯過", "If you arrive late and miss it:"), o14L("不補做、不退差額", "no make-up, no partial refund")] : null; }
  function r14BuyHTML(ev, T, b) {   /* 這筆買的是：跟著票種和張數變 */
    if (!T || !o14Cap(ev, T)) return "";
    var q = tQ(b, T), fee = r14Fee(T.price) * q, k = T.key;
    return '<div class="hd"><h2>' + o14L("確認票券", "Review tickets") + '</h2></div><div class="r14-card">' + r14KV([
      [o14L("票種", "Ticket"), o14L(T.name + " × " + q + " 張", o14Name(T) + " × " + q)], r14Inc(k, q), r14At(k), r14Pos(k),
      k === "vvip" ? ["1V1", o14L("每人 60 秒，含換人約 10 秒", "60 sec each, incl. about 10 to change over")] : null, r14LateRow(k), [o14L("付款方式", "Payment"), o14L("信用卡，保留後 10 分鐘內付完", "Credit card, within 10 minutes of holding")]
    ].concat(r14Late() ? [[o14L("退票", "Refunds"), o14L("一般退票期限已過", "The refund period has ended"), o14L("可在 2/14 14:45 前轉讓", "You can transfer before 14:45, Feb 14")]] : [
      [o14L("2/4（含）前", "Refund by Feb 4"), (q > 1 ? o14L(q + " 張全退，", "All " + q + ": ") : "") + o14L("退 " + nt(T.price * q - fee), nt(T.price * q - fee) + " back"), o14L("手續費 " + nt(fee), nt(fee) + " fee")],
      [o14L("2/5 起", "From Feb 5"), o14L("不受理一般退換，可轉讓", "No regular refunds. You can still transfer")]])) + '</div><p class="r14-n">' + o14L("取消、改期等不是你造成的，全額退款。", "Full refund if the show is cancelled or rescheduled, or for reasons that are not your fault.") + '</p>';
  }

  /* 購票須知：整頁、不用登入、點一下展開；✕、Esc、「我看完了」都能關 */
  function r14Block(x) { return Array.isArray(x) ? r14KV([x]) : /^## /.test(x) ? '<h4>' + esc(x.slice(3)) + '</h4>' : '<p>' + esc(x) + '</p>'; }
  function r14Open(R, past, done, consent) {   /* past＝2：朋友收票時看的，他還沒同意，不能寫「你同意的版本」 */
    var L = sxEN() ? "en" : "zh", D = R[L];
    // Do not rewrite the stored agreement or historical receipts. Only
    // reorder the current overview and add a separate product note.
    var overview = D.q.slice(), current = R === R14;
    if (current && !past && overview.length === 5 && /退票|Refunds/.test(overview[4][0])) overview.unshift(overview.pop());
    var collector = o14L("1V1 席限定，每張附一張編號典藏票與黑色封套。15:40 前報到領取，入場請出示電子票 QR。", "Only 1V1 includes a numbered collector’s ticket and black sleeve. Check in by 15:40 to collect it. Use your digital QR for entry.");
    if (past === 2) collector = r14GiftNote();
    function block(x) {
      if (L !== "en" || !current || past) return r14Block(x);
      function caption(t) {
        return typeof t !== "string" ? t : t.replace(/Hold and pay/g,"Hold & enter card").replace(/Front doors/g,"Front area opens").replace(/Back doors/g,"Back area opens");
      }
      return r14Block(Array.isArray(x) ? x.map(caption) : caption(x));
    }
    var e = r14Page(o14L("購票須知", "Ticket rules"),
      '<div class="ann">' + (past ? '<p><span>' + (past === 2 ? o14L("這張票適用的版本", "Version for this ticket") : o14L("你同意的版本", "The version you agreed to")) + '</span>' + esc(R.label[L]) + '</p>' : '') + '<p><span>' + o14L("公告日期", "Announced") + '</span>' + esc(R.notice[L]) + '</p><p><span>' + o14L("開賣日期", "On sale") + '</span>' + esc(R.sale[L]) + '</p></div>' +
      '<h3>' + (past === 2 ? o14L("收票前，先看這 5 點", "5 things to know before accepting") : past ? o14L("購票須知重點", "Ticket rules at a glance") : o14L("買票前，先看這 5 點", "5 things to know before you buy")) + '</h3>' +
      overview.map(function (x, i) { return '<details class="q"><summary><u aria-hidden="true">' + (i + 1) + '</u><span><b>' + esc(x[0]) + '</b><em>' + esc(x[1]) + '</em></span><i aria-hidden="true"></i></summary><div class="op">' + x[2].map(block).join("") + '</div></details>'; }).join("") +
      D.more.map(function (x, i) { return '<details class="m"><summary><b>' + esc(x[0]) + '</b><i aria-hidden="true"></i></summary><div class="op">' + (current && i === 0 ? '<p class="n14-collect-info">' + (past ? o14L("本場典藏票說明（另列）", "Separate collector’s ticket information") + '<br>' : "") + esc(collector) + '</p>' : "") + x[1].map(block).join("") + '</div></details>'; }).join(""),
      '<p>' + o14L("往下還有票種內容、入場和主辦資訊", "Scroll down for tickets, entry and organiser") + '</p><button type="button" class="go" data-r14>' + (consent ? o14L("我看完了，同意", "I’ve read and agree") : o14L("我看完了", "Done reading")) + '</button>', done);
    e.addEventListener("toggle", function (v) {   /* 點開的那一段超出畫面 → 往上捲到看得到 */
      var d = v.target, sc = e.querySelector(".sc"); if (!d.open || !sc) return; var a = d.getBoundingClientRect(), s = sc.getBoundingClientRect(), y = Math.min(a.bottom - s.bottom + 12, a.top - s.top - 4);
      if (y > 0) try { sc.scrollBy({ top: y, behavior: "smooth" }); } catch (x) { sc.scrollTop += y; }
    }, true);
    return e;
  }
  function r14Page(title, body, foot, done) {   /* 整頁視窗：購票須知、比較票種共用 */
    r14Css(); r14Shut(); var from = document.activeElement, e = document.createElement("div"), t0 = Date.now();
    e.className = "r14"; e.id = "r14"; e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.setAttribute("aria-labelledby", "r14-h");
    e.innerHTML = '<header><h2 id="r14-h">' + esc(title) + '</h2><button type="button" class="x" data-r14 aria-label="' + o14L("關閉", "Close") + '">✕</button></header><div class="sc" tabindex="-1">' + body + '</div><footer>' + foot + '</footer>';
    e.addEventListener("click", function (v) { if (v.target.closest("[data-r14]") && Date.now() - t0 > 400) { e.__read = !!v.target.closest("button.go[data-r14]"); r14Shut(); } }); e.__done = done;   /* 連點兩下打開時，第二下剛好在「我看完了」上面：0.4 秒內不關 */
    e.addEventListener("keydown", function (v) {
      if (v.key === "Escape") { v.stopPropagation(); return r14Shut(); }
      if (v.key !== "Tab") return; var f = e.querySelectorAll("button,summary"), a = f[0], z = f[f.length - 1];
      if (v.shiftKey && document.activeElement === a) { v.preventDefault(); z.focus(); } else if (!v.shiftKey && document.activeElement === z) { v.preventDefault(); a.focus(); }
    });
    e.__from = from; document.body.appendChild(e); ovPush(); try { e.querySelector(".sc").focus({ preventScroll: true }); } catch (x) {}
    return e;
  }
  function r14Shut() { var e = document.getElementById("r14"); if (!e) return; var f = e.__from; e.remove(); ovTidy(); if (f && f.isConnected) try { f.focus({ preventScroll: true }); } catch (x) {} if (e.__done) e.__done(); }
  function r14Ver(v, k) {
    var box = k === 2 && document.getElementById("a14-ck"), owner = n14Reads.account;
    var ticket = S.pendingTransfer, lang = sxEN(), version = S.accV, canAgree = !!(box && !S.accOk);
    function isCurrent() {
      return !!(box && box.isConnected && box === document.getElementById("a14-ck") &&
        ticket === S.pendingTransfer && owner === n14Reads.account && version === S.accV && lang === sxEN() && !document.hidden);
    }
    function showRules(rules) {
      if (k === 2 && (!isCurrent() || rules.v && version && rules.v !== version)) return;
      var page = r14Open(rules, v ? k || true : false, canAgree ? function () {
        if (page && page.__read && isCurrent() && !S.accOk) box.click();
      } : null, canAgree);
      return page;
    }
    if (!v || v === R14.v) return showRules(R14);
    api("/ticket/rules?event=meet-20270214&json=1&v=" + encodeURIComponent(v)).then(function (j) {
      if (j && j.ok && j.rules && (!j.rules.v || j.rules.v === v)) showRules(j.rules);
      else toast(o14L("這一版須知現在打不開，請寫信給我們。", "This version can’t be opened right now. Please email us."));
    }).catch(function () { toast(o14L("連不上伺服器，請再試一次。", "Can’t reach the server. Please try again.")); });
  }

  /* 我的票：照片、票種、第幾張、日期時間地點、QR */
  function r14No(t) {
    var top = S.layers[S.layers.length - 1], L = top === "bought" && S.sum ? sumNew(S.sum) : awShow(t.eventId), i = L.map(function (x) { return x.id; }).indexOf(t.id);
    return i < 0 || L.length < 2 ? "" : o14L("第 " + (i + 1) + " 張／共 " + L.length + " 張", "Ticket " + (i + 1) + " of " + L.length);
  }
  function c14Card(t, ev) {
    c14Css(); r14Css(); t14Css();
    var st = v2State(t, ev), k = t.tier || "", d = n14Date(ev);
    var inUse = st.c === "used" && !!qrOf(t), show = st.c === "ok" && !!qrOf(t) || inUse;
    var tier = r14Tn(k, t.tierName) || o14L("入場票", "Admission");
    var doors = k === "vvip" ? o14L("請於 15:40 前報到", "Check in by 15:40") : c14Doors(k) ? o14L(c14Doors(k) + " 進場", "Doors " + c14Doors(k)) : "";
    var info = t.transferPending ? o14L("等朋友收票中", "Waiting for your friend to accept.") : o14L("點一下放大 QR", "Tap to enlarge QR");
    var status = inUse ? o14L("已入場，不能重複進場", "Admitted · No re-entry") : t.transferPending ? o14L("轉讓中", "Transfer pending") : doors;
    var row = [d.year, d.date].filter(Boolean).join(".") + (sxEN() ? " " + d.day : "（" + d.day.slice(-1) + "）");
    var box = show ? '<button type="button" class="c14-qr' + (inUse ? ' qr-in' : '') + '" data-act="v2-zoom" data-id="' + esc(t.id) + '" aria-label="' + info + '"><canvas data-v2="' + esc(t.id) + '" width="480" height="480" aria-hidden="true"></canvas></button>' +
        '<span class="n14-qr-hint">' + (inUse ? esc(inTx(t)) : info) + '</span>'
      : '<div class="c14-st ' + st.c + '" role="status"><b>' + esc(st.b) + '</b>' + (st.s ? '<span>' + esc(st.s) + '</span>' : '') +
        (st.c === "wait" && isLive(t) ? '<button type="button" class="n14-reload" data-act="mine-retry">' + o14L("重新整理", "Refresh") + '</button>' : '') + '</div>';
    if (typeof window.n14CollectorCard === "function") {
      var level = (ev.tiers || []).find(function (x) { return x.key === k; });
      var art = window.n14CollectorCard({k:k, en:sxEN(), tier:tier, row:row, time:d.time, place:n14Place(ev),
        state:inUse ? "in" : st.c, status:status, show:show, pending:!!t.transferPending, id:t.id, box:box,
        price:t.price != null ? t.price : (level && level.price)});
      if (art) return art;
    }
    return '<article class="tk-pass c14-tk n14-pass t-' + esc(k) + ' is-' + (inUse ? "in" : st.c) + '">' +
      '<div class="ph" style="background-image:url(' + esc(asset(C14.tier[k] || C14.hero)) + ')"><p><span>CHANCE</span>' + o14L('<span class="n14-ten">出道十年</span>首場演唱會', '<span class="n14-ten">10th Anniversary</span>First Solo Concert') + '</p>' +
      '<b' + (sxEN() ? ' class="en"' : '') + '>' + esc(tier) + '</b></div>' +
      '<div class="bd"><span class="n14-caption" hidden>' + o14L("CHANCE 出道十年 首場演唱會", "CHANCE 10th Anniversary · First Solo Concert") + '</span><div class="n14-day"><span>' + esc(row) + '</span><span>' + esc(d.time) + o14L(" 開演", " Show") + '</span></div><div class="n14-hall">' + esc(n14Place(ev)) + '</div></div>' +
      '<div class="st">' + (status && show ? '<strong class="n14-doors">' + esc(status) + '</strong>' : '') + box +
      '<div class="n14-serial">' + o14L("票號 ", "No. ") + '<bdi>' + esc(t.id) + '</bdi></div></div></article>';
  }

  /* 我的票下面：你同意的購票須知。沒有紀錄的票照實寫，不補 */
  var R14M = "heartbeats0693@gmail.com";
  function r14AgreeHTML(t) {
    if (t._out) return "";
    var a = t.agree, y = t.buy || {}, en = sxEN(), late = r14Late(), d = a && tw(a.at);
    if (!a) return '<div class="r14-ag none"><p>' + o14L("這張票沒有留下同意紀錄。", "There is no agreement record for this ticket.") + '</p><button type="button" data-act="r14-ver">' + o14L("看現在的購票須知", "See the current ticket rules") + '</button></div>';
    return '<details class="r14-ag" data-ag="' + esc(t.id) + '"' + (S.agOpen === t.id ? ' open' : '') + '><summary><b>' + o14L("你同意的購票須知", "The rules you agreed to") + '</b><i aria-hidden="true"></i></summary>' + r14KV([
      [o14L("同意時間", "Agreed on"), d ? d.getUTCFullYear() + "/" + (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " " + hm(a.at) : ""],
      [o14L("須知版本", "Version"), (a.l && a.l[en ? "en" : "zh"]) || a.v],
      late ? [o14L("退票", "Refunds"), o14L("一般退票期限已過", "The refund period has ended")] : y.given ? [o14L("2/4（含）前", "Until Feb 4"), o14L("可退票，手續費 10%", "Refund with a 10% fee")] : [o14L("2/4（含）前", "Until Feb 4"), o14L("退這張，退 " + nt(y.price - r14Fee(y.price)), "This ticket: " + nt(y.price - r14Fee(y.price)) + " back")],
      [o14L("2/5 起", "From Feb 5"), o14L("不受理一般退換，可轉讓", "No regular refunds. You can still transfer")],
      late || y.given ? null : [o14L("怎麼退", "How to refund"), o14L("寄信到 " + R14M + "，寫購票 Email 和票號", "Email " + R14M + " with your purchase email and ticket number"), o14L("以寄出時間為準", "The time you send it counts")],
      [o14L("取消或改期", "If cancelled or moved"), o14L("全額退款", "Full refund")]
    ].filter(Boolean)) + (late || y.given ? '' : '<a class="r14-ml" href="mailto:' + R14M + '?subject=' + encodeURIComponent(o14L("2/14 演唱會退票 ", "Refund for Feb 14 concert ") + t.id) + '&body=' + encodeURIComponent(o14L("我要退這張票。\n票號：" + t.id + "\n購票 Email：" + myEmail() + "\n", "I would like to refund this ticket.\nTicket no.: " + t.id + "\nPurchase email: " + myEmail() + "\n")) + '">' + o14L("寫退票信", "Write a refund email") + '</a>') + '<button type="button" data-act="r14-ver" data-v="' + esc(a.v) + '">' + o14L("看當時的完整須知", "See the full rules from then") + '</button></details>';
  }
  document.addEventListener("toggle", function (e) { var id = e.target && e.target.getAttribute && e.target.getAttribute("data-ag"); if (id) { if (e.target.open) S.agOpen = id; else if (S.agOpen === id) S.agOpen = null; } }, true);

  /* 朋友收票：先看這張票的內容，勾同意才能收 */
  function a14Ck() { return '<button type="button" class="ck" role="checkbox" aria-checked="' + !!S.accOk + '" id="a14-ck"><i aria-hidden="true"></i><span>' + o14L("我看過上面的內容，同意", "I have read the above and agree to") + '</span></button><button type="button" class="lk" id="a14-tm">' + o14L("購票須知", "the ticket rules") + '</button>'; }
  function a14Sheet(j, ok) {
    var ev = j.event || {}, k = j.tier || "ga", btn = '<button class="tk-btn p" data-sact="accept">' + o14L("同意並收下這張票", "Agree and accept this ticket") + '</button>';
    S.accEv = ev.id; S.accV = j.rules || R14.v; S.accOk = false; c14Css(); o14Css(); r14Css();
    sheet('<div class="o14 a14"><header><button type="button" class="bk" data-sact="close" aria-label="' + o14L("返回", "Back") + '"><i aria-hidden="true"></i></button><h1>' + o14L("收下門票", "Accept ticket") + '</h1><span></span></header><div class="o14-sc">' + o14EvHTML(ev) +
      '<div class="hd"><h2>' + o14L("朋友送你一張票", "A friend sent you a ticket") + '</h2></div><div class="r14-card">' + r14KV([
        [o14L("票種", "Ticket"), r14Tn(k, j.tierName) + o14L(" × 1 張", " × 1")], r14Inc(k, 1, true), r14At(k), r14LateRow(k), r14Pos(k),
        r14Late() ? [o14L("退票", "Refunds"), o14L("一般退票期限已過", "The refund period has ended")] : [o14L("退票", "Refunds"), o14L("2/4（含）前可退，手續費 10%", "Until Feb 4, 10% fee"), o14L("收票不會重新計算期限", "Accepting does not restart it")],
        Number(j.exp) > 0 ? [o14L("收票期限", "Accept by"), o14L(hm(new Date(j.exp).toISOString()) + " 前", "Before " + hm(new Date(j.exp).toISOString()) + " (Taipei time)"), o14L("過了請朋友再傳一次連結", "After that, ask your friend for a new link")] : [o14L("收票期限", "Accept by"), o14L("2/14 14:45 前", "Feb 14, before 14:45")]]) + '</div><p class="r14-n">' + o14L("收下後，朋友的 QR 會失效，請用你自己的\u00a0QR\u00a0入場。", "After you accept, your friend’s QR stops working. Please enter with your own QR.") + '</p>' +
      holderPartHTML() + '<div class="ag">' + a14Ck() + '</div><div id="tk-accarea">' + (ok ? btn : loginPartHTML(o14L("登入並收下", "Sign in and accept"), o14L("用 Email 登入，不用先註冊。票會收進這個帳號。", "Sign in with your email. No sign-up needed. The ticket goes into this account."))) + '</div></div></div>');
    sheetEl.__until = Number(j.exp) || Date.now()+600000;
    o14Light(); sheetEl.querySelector(".tk-box").classList.add("a14-box");
    var later=document.createElement("button"); later.type="button"; later.className="tk-btn g n14-later";
    later.dataset.sact="gift-later"; later.textContent=o14L("先不要","Not now");
    later.addEventListener("click",function () { if (!S.accBusy) closeSheet(); });
    sheetEl.querySelector(".a14 .o14-sc").appendChild(later);
    $("#a14-ck").addEventListener("click", function () { S.accOk = !S.accOk; this.setAttribute("aria-checked", S.accOk); this.classList.remove("err"); hap(8); if (S.accOk) msg("#tk-trmsg", ""); });
    $("#a14-tm").addEventListener("click", function () { r14Ver(S.accV, 2); });
    if (!ok) bindLogin2(function () { acceptIncoming(S.pendingTransfer); });
  }
  function a14Login(pt) {   /* 登入過期：把按鈕換成登入，登入完接著收 */
    var ar = $("#tk-accarea"); if (!ar) return;
    ar.innerHTML = loginPartHTML(o14L("登入並收下", "Sign in and accept")); bindLogin2(function () { acceptIncoming(pt); });
    msg("#tk-lmsg2", o14L("登入已過期，請重新登入，再收下這張票。", "Your sign-in has expired. Please sign in again to accept this ticket.")); var sc = ar.closest(".o14-sc"); if (sc) sc.scrollTop = sc.scrollHeight;   /* 不叫鍵盤：Email 已經填好，鍵盤會蓋住登入格 */
  }
  function a14Ok() {
    if (!is14(S.accEv) || S.accOk) return true;
    msg("#tk-trmsg", o14L("請先看過並勾選同意購票須知。", "Please read and tick to agree to the ticket rules.")); var c = $("#a14-ck"); if (c) { c.classList.add("err"); try { c.scrollIntoView({ block: "center" }); } catch (e) {} } return false;
  }

  /* 付款畫面：只換外觀和提示 */
  function p14Sum(evTier, q, amt) { return '<div class="p14-sum"><p>' + o14L("CHANCE 出道十年 首場演唱會", "CHANCE · First Solo Concert") + '</p><div><b>' + esc(evTier + o14L(" × " + q + " 張", " × " + q)) + '</b><strong>' + nt(amt) + '</strong></div></div>'; }
  function p14Order(b, ev, amt, snap) { if (snap) return p14Sum(snap.title, snap.qty, snap.amount); var T = (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0]; return p14Sum(T ? o14Name(T) : "", T ? tQ(b, T) : 1, amt); }
  function n14Release(b, g, email) {
    var same = function () { var lo = lastOrder(b.evId); return n14Buyer(lo) && lo.no === g.no && lo.email === email; };
    if (!same() || n14Pending(b.evId)) return;
    S.p14Ok = null;
    b.n14Releasing = true; b.n14ReleaseNote = "";
    var sync = function () {
      if (S.buy === b && o14Top()) o14Sync(true);
    };
    sync();
    var finish = function (r) {
      b.n14Releasing = false;
      if (!same()) { sync(); return; }
      if (r && r.error === "already_paid") {
        lsSet("tk:unseen", JSON.stringify({ no: g.no, email: email, evId: b.evId, t: Date.now() }));
        if (S.buy === b && o14Top()) awaitPurchase(b.evId, b.kind);
        else unBack();
        return;
      }
      if (r && (r.ok === true || r.error === "expired")) {
        lsSet("tk:lastorder", null);
      } else {
        b.n14ReleaseNote = o14L("尚未確認取消保留。請先更新票況，這次沒有送出付款。", "Release unconfirmed. Refresh availability. No payment sent.");
      }
      sync(); evReload();
    };
    apiT("/ticket/order/cancel", { no: g.no, email: email }, 6800).then(finish, function () { finish(null); });
  }
  function p14Dress(sh, g, b, ev, endFn, snap) {
    r14Css(); sh.classList.add("ecpg-14"); var end = Date.now() + (g.holdLeft > 0 ? g.holdLeft : 6e5), dead = Date.now() + 895e3, pay = sh.querySelector(".ecpg-pay");   // dead：後台從按下「保留」起 15 分鐘就不收這一筆
    sh.__holdEnd = end;
    sh.__payEnd = dead;
    sh.querySelector(".ecpg-hd b").textContent = o14L("信用卡付款", "Pay by card"); sh.querySelector(".ecpg-sum").innerHTML = p14Order(b, ev, g.amount, snap);
    pay.innerHTML = '<span>' + o14L("確認付款", "Pay") + '</span> <span>' + nt(g.amount) + '</span>';
    var safe = sh.querySelector(".ecpg-safe"), sfx = function (a, c) { var x = '<span>' + a + '</span><span>' + c + '</span>'; if (safe.__x !== x) { safe.__x = x; safe.innerHTML = x; } };
    pay.parentNode.insertBefore(sh.querySelector(".ecpg-safe"), pay);
    var line = function (cls, tx) { var p = document.createElement("p"); p.className = cls; p.textContent = tx; sh.querySelector(".ecpg-sum").insertAdjacentElement("afterend", p); return p; }, qn = tQ(b, (ev.tiers || []).filter(function (x) { return x.key === b.tier; })[0]);
    if (g.had > 0) line("p14-had", o14L("你已經有 " + g.had + " 張票，這次再買 " + qn + " 張。", "You already have " + g.had + (g.had > 1 ? " tickets" : " ticket") + ". This adds " + qn + " more."));
    if (S.p14Note && Date.now() - S.p14Note < 30000) line("p14-note", o14L("剛剛沒有付成功，沒有扣款。" + (S.p14Why && !/^(付款)?(沒有成功|失敗)$/.test(S.p14Why) ? "銀行回覆：" + S.p14Why + "。" : "") + "可以換一張卡再試。", "That payment did not go through and you were not charged. You can try another card.")).setAttribute("role", "alert"); S.p14Note = 0;
    var h = document.createElement("div"); h.className = "p14-hold"; h.innerHTML = '<span></span><b></b>'; pay.parentNode.insertBefore(h, sh.querySelector(".ecpg-safe"));
    if (window.n14Seal) sh.__seal = window.n14Seal.attach(sh, pay, sxEN(), nt(g.amount), hap, b);
    var tick = function () {
      if (!sh.isConnected || document.getElementById("ecpg-sheet") !== sh || sh.__closed) return clearInterval(tm);
      if (Date.now() >= dead && !sh.__busy && !pay.classList.contains("pm-busy")) { clearInterval(tm); return endFn && endFn(); }
      var s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), t = h.firstChild, n = h.lastChild;
      var x = s <= 0 ? o14L("保留已結束", "Your hold ended") :
        s <= 120 ? o14L("保留時間即將結束", "Your hold ends soon") :
        o14L("名額保留到 " + hm(new Date(end).toISOString()), "Held until " + hm(new Date(end).toISOString()) + " (Taipei time)");
      var y = s ? ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2) : "";
      safe.classList.toggle("compact", !!s && !sh.__busy && !pay.classList.contains("pm-busy"));
      if (sh.__seal) sh.__seal.tick(!s, sh.__busy || pay.classList.contains("pm-busy"));
      if (sh.__busy || pay.classList.contains("pm-busy")) {
        x = o14L("正在處理付款", "Processing payment"); y = "";
        sfx(o14L("請保持這個畫面開啟。", "Please keep this screen open."), o14L("結果出來前，請不要再付一次。", "Please don’t pay again until you have a result."));
      } else {
        var label = s ? o14L("確認付款", "Pay") : o14L("重新確認名額並付款", "Recheck & pay");
        if (!sh.__seal && pay.firstElementChild && pay.firstElementChild.textContent !== label) pay.firstElementChild.textContent = label;
        pay.classList.toggle("n14-renew", !s);
        if (!s) sfx(o14L("將先確認是否還有名額。", "We will check availability again."), o14L("有名額才會送出付款。", "Payment proceeds only if available."));
        else sfx(o14L("請在倒數結束前完成付款。", "Pay before the timer ends."), o14L("卡號由綠界處理", "Card via ECPay"));
      }
      if (t.textContent !== x) t.textContent = x;
      if (n.textContent !== y) n.textContent = y;
      h.classList.toggle("end", s <= 120 && !sh.__busy);
    }, tm = setInterval(tick, 500);
    sh.__holdTick = tick; tick();
  }
  var P14_IC = { lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>', tk: '<path d="M3.5 7h17v3.4a1.8 1.8 0 000 3.4V17h-17v-3.4a1.8 1.8 0 000-3.4z"/><path d="M14 7.5v9" stroke-dasharray="2 2"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>' };
  function p14HTML(o) {
    return '<div class="p14"><header>' + (o.back ? '<button type="button" class="bk" data-act="done-close" aria-label="' + o14L("返回", "Back") + '"><i aria-hidden="true"></i></button>' : '<span></span>') + '<h1>' + esc(o.nav) + '</h1><span></span></header><div class="sc"><div class="em"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P14_IC[o.ic] + '</svg></div><h2 id="tk-payh">' + esc(o.h) + '</h2>' + (o.prior ? n14PriorSlot() : "") + '<p id="tk-payn">' + o.p.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</p>' + (o.sum || "") + (o.no ? '<p class="p14-no"><span>' + o14L("訂單編號 ", "Order no. ") + '<b>' + esc(o.no) + '</b></span><span>' + o14L("有問題請寫信到 ", "Questions? Email ") + '<b>heartbeats0693@gmail.com</b></span></p>' : "") + '</div><footer>' + o.f + '</footer></div>';
  }
  function p14Off() { var e = document.getElementById("p14-ov"); if (e) { e.remove(); ovTidy(); } }
  function p14QuitOff() { var e = document.getElementById("p14-q"); if (e) { e.remove(); n14Focus(document.querySelector("#ecpg-sheet.in.ecpg-14 .ecpg-x")); } }
  function p14Quit(n, go) {   /* 付款面板按 ✕ 或手機上一頁：先問，按「放掉」名額才放出去 */
    p14QuitOff(); r14Css(); var e = document.createElement("div"); e.id = "p14-q"; e.setAttribute("role", "alertdialog"); e.setAttribute("aria-modal", "true"); e.setAttribute("aria-labelledby", "p14-qh");
    e.innerHTML = '<div><h2 id="p14-qh">' + o14L("要放掉這 " + n + " 張票嗎？", n > 1 ? "Give up these " + n + " tickets?" : "Give up this ticket?") + '</h2><p>' + o14L("放掉後，別人馬上可以買走。還沒有扣款。", "Someone else can buy " + (n > 1 ? "them" : "it") + " right away. You have not been charged.") + '</p><button type="button" class="go" data-q="k">' + o14L("繼續付款", "Keep paying") + '</button><button type="button" class="go l" data-q="x">' + o14L("放掉", "Give up") + '</button></div>';
    e.addEventListener("click", function (v) { var b = v.target.closest("[data-q]"); if (!b && v.target !== e) return; p14QuitOff(); if (b && b.getAttribute("data-q") === "x") go(); });
    document.body.appendChild(e); hap(8); try { e.querySelector(".go").focus({ preventScroll: true }); } catch (x) {}
  }
  function p14Over(o) { p14Off(); r14Css(); var e = document.createElement("div"); e.id = "p14-ov"; e.className = "p14-ov"; e.setAttribute("role", "dialog"); e.setAttribute("aria-modal", "true"); e.innerHTML = p14HTML(o).replace(/ id="tk-pay[hn]"/g, ""); document.body.appendChild(e); ovPush(); return e; }
  function p14Lock(sum, left, url) {   /* 名額鎖住了，正在去銀行；手機沒跳過去時給一顆按鈕 */
    var t = left > 0 ? hm(new Date(Date.now() + left).toISOString()) : "";
    var e = p14Over({ nav: o14L("付款中", "Paying"), ic: "lock", h: o14L("名額已鎖住", "Your place is locked"), p: t ? [o14L("名額保留到 " + t + "。", "Held until " + t + " (Taipei time)."), o14L("請在這之前完成銀行的簡訊驗證。", "Please finish your bank’s check before then.")] : [o14L("請完成銀行的簡訊驗證。", "Please finish your bank’s check.")], sum: sum, f: '<p class="w" role="status">' + o14L("正在打開銀行驗證…", "Opening your bank’s page…") + '</p>' });
    setTimeout(function () { if (!e.isConnected) return; var b = document.createElement("button"); b.type = "button"; b.className = "go"; b.textContent = o14L("打開銀行驗證", "Open my bank’s page"); b.onclick = function () { location.href = url; }; var f = e.querySelector("footer"); f.innerHTML = ""; f.appendChild(b); }, 12000);
  }
  function p14Miss(sum, why, sure) {   /* why：dup＝別的視窗付好了、replaced＝換到別的視窗付、expired＝保留時間過了，其他＝賣完了 */
    var bt = function (k, zh, en, l) { return '<button type="button" class="go' + (l ? " l" : "") + '" data-p="' + k + '">' + o14L(zh, en) + '</button>'; }, two = bt("a", "重新選票", "Choose again") + bt("h", "回演唱會主頁", "Back to the concert page", 1);
    var o = why === "dup" ? { nav: o14L("已經買好", "Already booked"), ic: "ok", h: o14L("你已經買好了", "You already have this ticket"), p: [o14L("上一筆已付款成功。", "Your previous payment succeeded."), o14L("這裡沒有扣款。", "You were not charged here.")], f: bt("w", "看我的票", "My tickets") }
      : why === "replaced" ? { nav: o14L("付款", "Payment"), ic: "clock", h: o14L("付款換到另一個視窗了", "Your payment moved to another window"), p: sure ? [o14L("你後來又開了一次付款，請在那邊付。", "You opened a newer payment. Please finish it there."), o14L("這裡沒有扣款。", "You were not charged here.")] : [o14L("目前的訂單已變更。", "The current order changed."), o14L("如果剛送出付款，請先查詢結果。", "If you just paid, check the result first.")], f: bt("b", "回到選票", "Back to tickets") }
      : why === "expired" ? { nav: o14L("保留時間到了", "Time is up"), ic: "clock", h: o14L("保留時間過了，沒有扣款", "Your hold ended. No charge"), p: [o14L("名額已經放開，票可能還有。", "Your place was released. There may still be tickets."), o14L("請重新選一次。", "Please choose again.")], f: two }
      : { nav: o14L("沒有買到", "Not booked"), ic: "tk", h: o14L("名額沒有了，沒有扣款", "No places left, no charge"), p: [o14L("這次沒有送出刷卡，", "Your card was not charged,"), o14L("也沒有幫你換成別種票。", "and we did not switch your ticket type.")], f: two };
    o.sum = sum; var e = p14Over(o);
    e.addEventListener("click", function (v) { var b = v.target.closest("[data-p]"); if (!b) return; var k = b.getAttribute("data-p"); p14Off();
      if (k === "h") { S.layers.indexOf("buy") >= 0 ? back() : (closeAll(), openLayer("buy")); }
      if (k === "w") landOn(function () { S.tab = "up"; openLayer("wallet"); });
      if (k === "a") o14Up(); });
    try { e.querySelector(".go").focus({ preventScroll: true }); } catch (x) {}
  }
  function p14SumLo(evId) { var lo = sumOrder(evId), ev = buyEvent(evId) || {}, T = lo && (ev.tiers || []).filter(function (t) { return t.key === lo.tier; })[0]; return T && lo.amt ? p14Sum(o14Name(T), Number(lo.tq) || 1, lo.amt) : ""; }
  function p14Chk(evId) { r14Css(); return p14HTML({ nav: o14L("付款中", "Paying"), ic: "clock", h: o14L("正在確認付款結果", "Checking your payment"), p: [o14L("已經付款的話，通常幾秒內就會確認。", "If you have paid, this usually takes a few seconds."), o14L("結果沒出來前，請不要再付一次。", "Please do not pay again before the result shows.")], sum: p14SumLo(evId), f: '<p class="w" role="status">' + o14L("正在查詢…", "Checking…") + '</p>' }); }
  function p14Wait(dn) {   /* 付款回來、票還沒到：同一頁把狀態說清楚 */
    r14Css(); var os = S.ost && S.ost.eventId === dn.evId ? S.ost : null, paid = !!(os && os.paid), failed = paid && os.ticket === "failed", spin = dn.pending === "check";
    var shop = '<button type="button" class="go l" data-act="done-close">' + o14L("回到 SHOP", "Back to SHOP") + '</button>', o = { back: true, nav: paid ? o14L("付款完成", "Paid") : o14L("付款中", "Paying"), ic: "clock", sum: p14SumLo(dn.evId), f: spin ? '<p class="w" role="status">' + o14L("正在查詢…", "Checking…") + '</p>' : '<button type="button" class="go" data-act="done-repoll">' + o14L("查詢結果", "Check the result") + '</button>' + shop };
    if (dn.pending === "declined") {
      o.nav = o14L("付款結果", "Payment result");
      o.h = o14L("這筆付款未成功", "Payment unsuccessful");
      o.p = [o14L("沒有扣款。", "You were not charged."), o14L("可以換一張卡再付一次，資料都還在。", "You can try another card. Your details are still here.")];
      o.f = '<button type="button" class="go" data-act="n14-retry">' + o14L("重新付款", "Pay again") + '</button>' + shop;
      return p14HTML(o);
    }
    if (dn.pending === "issued" && os && os.paid) {
      var walletOnly = dn.n14WalletOnly && !os.dup && !os.late && os.ticket === "issued";
      o.prior = os.ticket === "issued" && !os.dup && !os.late;
      if (walletOnly) o.ic = "ok";
      o.h = walletOnly ? o14L("付款完成，票券已發出", "Paid. Tickets issued") : o14L("付款成功，請核對票券", "Paid. Check your tickets");
      o.p = [walletOnly ? o14L("請在「我的票」核對票種、張數與入場 QR。", "Check your ticket type, quantity and entry QR in My tickets.") :
        o14L("請到「我的票」確認張數、轉讓與入場紀錄。", "Check your tickets, transfers and admission history in My tickets."), o14L("不用重新付款。", "No need to pay again.")];
      o.f = '<button type="button" class="go" data-act="done-wallet">' + o14L("查看我的票", "My tickets") + '</button><button type="button" class="go l" data-act="done-repoll">' + o14L("更新票券", "Refresh tickets") + '</button>';
      return p14HTML(o);
    }
    if (failed && (os.dup || os.late)) o.nav = o14L("這筆會退款", "Refund");
    if (failed && os.dup) { o.h = o14L("這張票付了兩次", "You paid twice for this ticket"); o.p = [o14L("先付的那筆已經出票，請到「我的票」看。", "Your first payment went through and your ticket is in My tickets."), o14L("這一筆會全額退款，信會寄到你的 Email。", "This one will be refunded in full. We will email you.")]; o.no = (sumOrder(dn.evId) || {}).no; o.f = '<button type="button" class="go" data-act="done-wallet">' + o14L("看我的票", "My tickets") + '</button>' + shop; }
    else if (failed && os.late) { o.h = o14L("付款超過時間，名額已經沒有了", "Paid too late, no places left"); o.p = [o14L("這筆會全額退款，不扣手續費。", "This payment will be refunded in full, with no fee."), o14L("退款的信會寄到你的 Email。", "We will email you about the refund.")]; o.no = (sumOrder(dn.evId) || {}).no; o.f = shop; }
    else if (failed) { o.h = o14L("付款已確認，票還在處理", "Paid, ticket still being prepared"); o.p = [o14L("我們會補發到「我的票」和你的信箱。", "We will send it to My tickets and your email."), o14L("請不要再付一次。", "Please do not pay again.")]; }
    else if (paid) { o.ic = "ok"; o.h = o14L("付款成功，票準備中", "Paid, your ticket is on its way"); o.p = [o14L("人多的時候最多一兩分鐘。", "This can take a minute or two when it is busy."), o14L("請不要再付一次。", "Please do not pay again.")]; }
    else { o.h = o14L("正在確認付款結果", "Checking your payment"); o.p = [o14L("正在確認有沒有付成功，先不要再付。", "We are checking whether it went through. Please do not pay again yet."), spin ? o14L("有結果會自動顯示。", "The result will show here by itself.") : navigator.onLine === false ? o14L("連線恢復後請再查詢，查詢不會扣款。", "Reconnect to check your payment. Checking does not charge you.") : o14L("銀行尚未回覆。可在這裡查詢原訂單，查詢不會扣款。", "The bank has not confirmed the result. Checking this order will not charge you.")]; }
    if (!spin && !paid && dn.pending === "slow" && n14CurrentSession()) {
      var held = n14Pending(dn.evId), last = held && lastOrder(dn.evId);
      if (last && dn.orderNo === last.no && held.no === last.no && n14SameOrder(last)) {
        o.no = last.no;
        o.p.push(o14L("請勿登出或換裝置重付。若一直查不到，請提供下方訂單編號給客服，勿提供卡號。",
          "Don’t sign out or retry on another device. If this continues, contact support with the order number below, never your card details."));
      }
    }
    return p14HTML(o);
  }
  function r14Css() {
    if (document.getElementById("r14-css")) return;
    var s = document.createElement("style"); s.id = "r14-css";
    s.textContent = '.r14,.r14-card,.r14-ag,.p14,.ecpg-14{--ink:var(--b14-ink);--soft:var(--b14-soft);--line:var(--b14-line);--gold:var(--b14-gold);--st:env(safe-area-inset-top)}html:has(#tk-test-banner) :is(.r14,.p14){--st:calc(env(safe-area-inset-top) + 40px)}\
.r14{position:fixed;inset:0;z-index:100010;display:flex;flex-direction:column;background:var(--b14-bg);color:var(--ink);font:400 17px/1.55 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;font-variant-numeric:tabular-nums}.r14 :is(h2,h3,h4,p){margin:0;color:inherit;font-family:inherit}.r14 button,.p14 button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}\
.r14 header{flex:none;display:flex;justify-content:space-between;align-items:center;padding:calc(var(--st) + 12px) 16px 8px 20px}.r14 header h2{font-size:23px;font-weight:700;color:var(--gold)}.r14 .x{width:46px;height:46px;border-radius:50%;background:var(--b14-pn);font-size:20px}\
.r14 .sc{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:4px 18px 24px;outline:0}.r14 .ann{margin-bottom:14px;padding:10px 14px;border-radius:12px;background:var(--b14-pn);color:var(--gold);font-weight:500}.r14 .ann span{display:inline-block;margin-right:14px}.r14 .sc>h3{margin-bottom:8px;font-size:18px;font-weight:700;color:var(--gold)}\
.r14 details{border-top:1px solid var(--line)}.r14 summary,.r14-ag summary{display:flex;cursor:pointer;list-style:none;-webkit-tap-highlight-color:transparent}.r14 summary::-webkit-details-marker,.r14-ag summary::-webkit-details-marker{display:none}.r14 summary{gap:12px;align-items:flex-start;padding:12px 0}.r14 .q u{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--gold);color:var(--b14-pn);font-size:17px;font-weight:700;text-decoration:none}.r14 .q span{flex:1;min-width:0}.r14 .q b{display:block;font-size:19px;font-weight:700;line-height:1.45;color:var(--gold)}.r14 .q em{display:block;font-style:normal;color:var(--soft)}.r14 .m summary{align-items:center;justify-content:space-between;min-height:54px;padding:4px 0}.r14 .m b{font-size:18px;font-weight:600;color:var(--gold)}\
.r14 summary i,.r14-ag summary i{flex:none;width:10px;height:10px;margin:8px 6px 0 0;border:solid var(--soft);border-width:0 2px 2px 0;transform:rotate(45deg)}.r14 .m summary i,.r14-ag summary i{margin-top:-4px}.r14 [open]>summary i,.r14-ag[open]>summary i{transform:rotate(225deg);margin-top:13px}.r14 .m[open]>summary i,.r14-ag[open]>summary i{margin-top:4px}\
.r14 .op{margin:0 0 14px;padding:14px 16px;border-radius:14px;background:var(--b14-pn)}.r14 .op>*+*{margin-top:9px}.r14 .op h4{font-size:17px;font-weight:700;color:var(--gold)}.r14 .op p{overflow-wrap:anywhere}.r14 .op .r14-kv+.r14-kv{margin-top:0}.r14 .op .r14-kv div{padding:6px 0;border:0}.r14 .op h4+.r14-kv{margin-top:2px}\
.r14 footer,.p14 footer{flex:none;padding:12px 18px max(18px,env(safe-area-inset-bottom))}.r14 footer{border-top:1px solid var(--line)}.r14 footer p{margin-bottom:9px;color:var(--soft);font-size:16px;text-align:center}.r14 .go,.p14 .go{display:block;width:100%;min-height:56px;border-radius:15px;background:var(--b14-go);color:var(--b14-gt);font-size:19px;font-weight:700}.p14 .go.l{min-height:52px;margin-top:9px;background:var(--b14-in);color:var(--b14-gold);box-shadow:inset 0 0 0 1px var(--b14-edge);font-size:18px}.r14 :is(button,summary):focus-visible,.r14-ag :is(button,summary):focus-visible,.p14 button:focus-visible{outline:3px solid #fff;outline-offset:2px}\
.r14-kv{margin:0}.r14-kv div{display:flex;justify-content:space-between;gap:14px;padding:9px 0;border-top:1px solid var(--b14-line)}.r14-kv div:first-child{border-top:0}.r14-kv dt{flex:none;max-width:46%;color:var(--b14-soft);font-size:17px;font-weight:400}.r14-kv dd{min-width:0;margin:0;color:var(--b14-ink);font-size:17px;font-weight:600;text-align:right;overflow-wrap:anywhere;word-break:keep-all;text-wrap:balance}.r14-kv dd span{display:block}.o14 .r14-kv dd span{color:inherit}\
.r14-card{padding:6px 16px;border:1px solid var(--line);border-radius:15px;background:var(--b14-pn)}.o14 .r14-n{margin:10px 2px 0;color:var(--soft)}.o14 [data-o="b"]{margin-top:8px}.o14 .ag .ck span{text-align:left}.o14 .ck.err i{border-color:var(--b14-red)}\
.r14-ag{margin:12px 0 0;padding:4px 18px 8px;border-radius:20px;background:var(--b14-pn);color:var(--b14-ink);font:400 17px/1.55 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;text-align:left}.r14-ag summary{align-items:center;justify-content:space-between;min-height:52px}.r14-ag summary b{font-size:18px;font-weight:700;color:var(--gold)}.r14-ag .r14-kv{border-top:1px solid var(--line)}.r14-ag .r14-ml{display:block;border-top:1px solid var(--line);color:var(--gold);font:600 17px/48px -apple-system,"PingFang TC",sans-serif;text-decoration:none}.r14-ag button{display:block;width:100%;min-height:48px;border:0;border-top:1px solid var(--line);padding:0;background:none;color:var(--gold);font:600 17px/1.4 -apple-system,"PingFang TC",sans-serif;text-align:left;cursor:pointer}.r14-ag.none{padding-top:14px}.r14-ag.none p{margin:0 0 10px;color:var(--soft);font-size:17px}\
.tk-sheet .tk-box.a14-box{position:relative;width:min(100%,470px);height:100%;max-height:none;padding:0;border:0;border-radius:0;overflow:hidden;background:var(--b14-bg)!important}.a14 .ag{margin:12px 0}.a14 .hd{margin-top:0}.tk-sheet .a14-box .o14 .ck span{font-size:18px}.tk-sheet .a14-box .ag .lk{color:var(--b14-gold)!important;-webkit-text-fill-color:var(--b14-gold)}.tk-sheet .a14-box :is(.r14-kv dt,.r14-n,.ev span){color:var(--b14-soft)!important;-webkit-text-fill-color:var(--b14-soft)}.tk-sheet .a14-box .r14-kv dd span{font-weight:600}.tk-sheet .a14-box .o14 h1{text-align:center}\
#tk-layers .tk-layer:is([data-layer=pass],[data-layer=bought]):has(.c14-tk),#tk-layers .tk-layer:has(.c14-tk) .aw-pass{--a-bg:var(--b14-bg);background:var(--b14-bg)!important}.c14-tk{background:var(--b14-pn)!important;color:var(--b14-ink)!important}.c14-tk .ph{height:190px}.c14-tk .ph img{object-position:50% 14%}#tk-layers .tk-layer:has(.c14-tk) :is(.tk-pager,.aw-pg){background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.28)}.c14-tk .ph::after{display:none}.c14-tk .bd{padding:14px 18px 0;border:0}.c14-tk .tn{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-bottom:6px}.c14-tk .tn b{font:700 24px/1.4 -apple-system,"PingFang TC",sans-serif;color:var(--b14-gold)}.c14-tk .tn span{font-size:17px;color:var(--b14-soft)}.c14-tk .r14-kv div:first-child{border-top:1px solid var(--b14-line)}.c14-tk .st{padding:10px 18px 18px}.c14-tk .c14-qr{padding:6px}.c14-tk .st p{margin:6px 0 0;color:var(--b14-soft)}\
.tk-sheet .tk-box:has(>.p14){position:relative;width:min(100%,470px);height:100%;max-height:none;padding:0;border:0;border-radius:0;background:var(--b14-bg)!important}\
.tk-sheet .tk-box.o14-box :is(#tk-em2,#tk-otp2){border:1px solid var(--b14-edge)!important;background:var(--b14-in)!important;color:var(--b14-ink)!important;-webkit-text-fill-color:var(--b14-ink);font-size:18px!important}.tk-sheet .tk-box.o14-box :is(.tk-hint:has(+ #tk-em2),#tk-lmsg2){font-size:17px!important;text-wrap:balance}\
.p14-ov{position:fixed;inset:0;z-index:100005}.p14{position:absolute;inset:0;display:flex;flex-direction:column;background:var(--b14-bg);color:var(--ink);font:400 17px/1.6 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;font-variant-numeric:tabular-nums}#tk-layers .tk-layer.p14-on{padding:0!important;overflow:hidden!important;background:var(--b14-bg)!important}.p14 :is(h1,h2,p){margin:0;color:inherit}.p14 header{flex:none;display:grid;grid-template-columns:48px 1fr 48px;align-items:center;min-height:60px;padding:calc(var(--st) + 6px) 8px 6px}.p14 header h1{font:700 19px/1.4 -apple-system,"PingFang TC",sans-serif;text-align:center;color:var(--gold)}.p14 .bk{display:grid;place-items:center;width:48px;height:48px}.p14 .bk i{width:13px;height:13px;margin-left:5px;border:solid var(--ink);border-width:0 0 2.5px 2.5px;transform:rotate(45deg)}\
.p14 .sc{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;align-items:center;justify-content:safe center;padding:12px 24px;text-align:center}.p14 .em{flex:none;display:grid;place-items:center;width:104px;height:104px;border:2px solid var(--b14-edge);border-radius:50%;background:var(--b14-pn);color:var(--gold)}.p14 .em svg{width:46px;height:46px}.p14 h2{margin:22px 0 10px;font:700 27px/1.4 "Noto Serif TC","Songti TC",serif;color:var(--gold)}.p14 .sc p{color:var(--soft)}.p14 .sc p span{display:block}.p14 .p14-sum{width:100%;margin-top:26px;border:1px solid var(--line);background:var(--b14-pn)}.p14 footer .w{padding:14px 0;color:var(--soft);text-align:center}\
.p14-sum{padding:13px 16px;border-radius:15px;background:var(--b14-p2);color:var(--b14-ink);text-align:left}.p14-sum p{margin:0;color:var(--b14-soft)!important;font-size:17px}.p14-sum div{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.p14-sum b,.ecpg-14 .p14-sum b{display:inline;font-size:18px;font-weight:700;color:var(--b14-gold)}.p14-sum strong{font-size:22px;font-weight:700;white-space:nowrap;color:var(--b14-gold)}\
.ecpg-sheet.ecpg-14{padding-top:16px;border:0;border-radius:26px 26px 0 0;background:var(--b14-pn);color:var(--b14-ink)}.ecpg-14 .ecpg-grab,.ecpg-14 .ecpg-card,.ecpg-14.ecpg-new .ecpg-card{display:none}.ecpg-14 .ecpg-hd b{font-size:22px;color:var(--gold)}.ecpg-14 .ecpg-x{background:var(--b14-p2);color:var(--b14-ink)}.ecpg-14 .ecpg-sum,.ecpg-14.ecpg-new .ecpg-sum{display:block;margin:12px 0 4px;padding:0;background:none}.ecpg-14 .ecpg-wait{color:var(--soft)}.ecpg-14 .ecpg-box{min-height:150px}\
.ecpg-14 .p14-hold{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:4px 0 12px;padding:11px 14px;border-radius:12px;background:var(--b14-on);color:var(--gold);font-weight:600}.p14-hold b{font-size:21px;font-variant-numeric:tabular-nums}.p14-hold.end{background:var(--b14-rb);color:var(--b14-red)}.ecpg-14 :is(.p14-had,.p14-note){margin:8px 0 4px;padding:11px 14px;border-radius:12px;background:var(--b14-p2);color:var(--b14-ink);font-size:17px;line-height:1.5}.ecpg-14 .p14-note{background:var(--b14-rb);color:var(--b14-red);font-weight:600}\
#p14-q{position:fixed;inset:0;z-index:100006;display:flex;align-items:flex-end;justify-content:center;padding:16px 16px max(22px,calc(env(safe-area-inset-bottom) + 12px));background:rgba(0,0,0,.66)}#p14-q>div{width:min(100%,440px);padding:24px 20px 18px;border-radius:24px;background:var(--b14-pn);color:var(--b14-ink);box-shadow:inset 0 0 0 1px var(--b14-edge);font:400 18px/1.55 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;text-align:center}#p14-q h2{margin:0 0 8px;color:var(--b14-gold);font:700 23px/1.4 -apple-system,"PingFang TC",sans-serif}#p14-q p{margin:0 0 18px;color:var(--b14-soft)}#p14-q .go{display:block;width:100%;min-height:56px;padding:0;border:0;border-radius:15px;background:var(--b14-go);color:var(--b14-gt);font:700 19px/1.3 -apple-system,"PingFang TC",sans-serif;cursor:pointer}#p14-q .go.l{margin-top:9px;background:var(--b14-in);color:var(--b14-gold);box-shadow:inset 0 0 0 1px var(--b14-edge)}#p14-q button:focus-visible{outline:3px solid #fff;outline-offset:2px}\
.p14 .sc .p14-no{margin-top:18px;overflow-wrap:anywhere}.p14 .p14-no b{color:var(--ink);font-weight:600}.ecpg-14 .ecpg-safe{margin:0 0 10px;color:var(--soft);font-size:16px}.ecpg-14 .ecpg-safe span{display:block;text-wrap:balance}\
.ecpg-14 .ecpg-pay{position:sticky;bottom:0;z-index:3;box-shadow:0 0 0 8px var(--b14-pn),0 40px 0 8px var(--b14-pn);height:56px;margin-top:0;border-radius:15px;background:var(--b14-go);color:var(--b14-gt);font-size:19px;line-height:56px}.ecpg-14 .ecpg-pay span+span{margin-left:10px}.ecpg-sheet.ecpg-14 .ecpg-pay.pm-busy{width:56px!important;margin:0 auto;border-radius:50%!important;background:var(--b14-go)!important;color:var(--b14-gt)!important}\
.ecpg-14 .ecpg-lbl{color:var(--gold);font-weight:700}.ecpg-14 .ecpg-row{border-color:var(--b14-edge);background:var(--b14-in);color:var(--b14-ink)}.ecpg-14 .ecpg-row.on{border-color:var(--gold);background:var(--b14-on)}.ecpg-14 .ecpg-rt i{color:var(--soft);font-size:16px}.ecpg-14 .ecpg-chip{background:linear-gradient(135deg,#d9b87e,#7d6640)}.ecpg-14 .ecpg-chip.plus{background:none;border-color:var(--soft);color:var(--ink)}.ecpg-14 .ecpg-radio{border-color:var(--soft)}.ecpg-14 .ecpg-row.on .ecpg-radio{border-color:var(--gold)}.ecpg-14 .ecpg-row.on .ecpg-radio:after{background:var(--gold)}\
.ecpg-14 #ECPayPayment,.ecpg-14 #ECPayPayment .ecpay-pl-type{color:var(--ink)}.ecpg-14 #ECPayPayment .ecpay-cit-title{color:var(--ink);font-weight:700}.ecpg-14 #ECPayPayment :is(input[type=tel],input[type=text],select){height:52px;min-height:52px;border:1px solid var(--b14-edge);border-radius:12px;background:var(--b14-in);color:var(--b14-ink);font-size:18px;padding:0 14px}.ecpg-14 #ECPayPayment :is(input[type=tel],input[type=text]):focus{border:2px solid var(--gold);padding:0 13px}.ecpg-14 #ECPayPayment input::placeholder{color:var(--soft);opacity:.8}.ecpg-14 #ECPayPayment a{color:var(--gold);font-size:16px}.ecpg-14 #ECPayPayment :is(.ecpay-ssl-txt,.epc-txt,.epc-txt *){color:var(--soft);font-size:16px}.ecpg-14 #ECPayPayment .ecpay-pay-check>div:last-child .epc-txt{color:var(--ink);font-size:17px}\
.c14-cmp{width:100%;border-collapse:collapse;table-layout:fixed;font-size:16px;line-height:1.35}.c14-cmp :is(th,td){padding:11px 3px;border-top:1px solid var(--b14-line);text-align:center;vertical-align:middle;font-weight:500;overflow-wrap:anywhere}.c14-cmp td{word-break:keep-all}.c14-cmp thead :is(th,td){position:sticky;top:0;z-index:1;padding-top:2px;border-top:0;background:var(--b14-bg);box-shadow:0 1px 0 var(--b14-edge);vertical-align:bottom}.c14-cmp thead b{display:block;font-size:19px;font-weight:700;color:var(--b14-gold)}.c14-cmp thead span{display:block;color:var(--b14-gold);font-size:16px;font-weight:600;white-space:nowrap}@media (max-width:380px){.c14-cmp thead span{font-size:15px;letter-spacing:-.3px}.c14-cmp :is(th,td){padding-left:1px;padding-right:1px}}@media (max-width:340px){.c14-cmp :is(thead td,tbody th){width:22%!important}.c14-cmp thead span{letter-spacing:-.6px}}.c14-cmp tbody th{padding-left:0;color:var(--b14-soft);font-weight:400;text-align:left}.c14-cmp :is(thead td,tbody th){width:27%}.c14-cmp i{font-style:normal}.c14-cmp .y{color:var(--b14-gold);font-size:22px;font-weight:700}.c14-cmp .n{color:#8b857a}.r14 .c14-cmp button{width:100%;min-height:46px;border-radius:12px;background:var(--b14-in);color:var(--b14-gold);box-shadow:inset 0 0 0 1px var(--b14-edge);font-size:17px;font-weight:700}.r14 .c14-cmp button[disabled]{background:var(--b14-off);color:var(--soft);font-size:16px}.r14 .c14-cn{margin-top:12px;color:var(--soft)}\
@media (min-width:600px){.r14>*,.p14>*{width:100%;max-width:520px;margin:0 auto}}@media (max-height:700px){.p14 .em{width:84px;height:84px}.p14 h2{margin-top:14px;font-size:25px}.p14 .p14-sum{margin-top:16px}.r14 summary{padding:9px 0}}';
    document.head.appendChild(s);
  }
  function c14Poster() { c14Css(); t14Css(); return '<img class="t14-po" src="' + esc(asset(C14.hero)) + '" alt="CHANCE 出道十年 首場演唱會">'; }
  /* 三種票（CÉON 12/28：不放照片、簡單、全黑）。顏色用 --b14- 那一套 */
  function t14Css() {
    if (document.getElementById("t14-css")) return;
    var s = document.createElement("style"); s.id = "t14-css";
    s.textContent = '.o14 .ts{gap:12px}.o14 .o14-t{position:relative;padding:14px 16px;gap:4px 12px}.o14 .o14-t .rd{align-self:flex-start;margin-top:3px}.o14 .o14-t .tx b{padding-right:110px}.o14 .o14-t .tx b{font-size:22px;line-height:1.35;color:var(--ink)}.o14 .o14-t strong{position:absolute;top:14px;right:16px;font-size:22px;line-height:1.35}.o14 .o14-t .tx span{font-size:17px}.o14 .o14-t .has{padding-left:36px;font-size:17px;color:var(--soft)}\
.aw-cb .cb-ph.c14-ph:has(.t14-po){aspect-ratio:1/1.08}.aw-cb .cb-ph.c14-ph .t14-po{object-position:50% 20%}.c14-ph:has(.t14-po)::after{display:none}\
#tk-layers .c14-tk .ph{height:210px;background:#080808}#tk-layers .c14-tk .ph img{object-position:100% 50%}.c14-tk .ph p,.c14-tk .ph b{position:absolute;z-index:1;left:20px;margin:0}.c14-tk .ph p{top:20px;font:500 18px/1.5 "Noto Serif TC","Songti TC",serif;color:#eee}.c14-tk .ph b{bottom:14px;font:700 38px/1.25 "Noto Serif TC","Songti TC",serif;color:var(--b14-gold)}#tk-layers .c14-tk .bd{border:0;padding-top:16px}.c14-tk .ph b.en{width:44%;font-size:28px;line-height:1.2}.c14-tk .bd .no{margin:0;padding-bottom:10px;font-size:18px;font-weight:600;color:var(--b14-gold)}';
    document.head.appendChild(s);
  }
  function c14Css() {
    if (document.getElementById("c14-css")) return;
    var s = document.createElement("style"); s.id = "c14-css";
    s.textContent = '.c14{--k1:#e3bd7d;--k2:#e58f97;--k3:#8fb9de}.k-vvip{--k:#e3bd7d}.k-vip{--k:#e58f97}.k-ga{--k:#8fb9de}\
.tk-layer.c14-on{padding:0!important;overflow:hidden!important;background:#030304!important}.c14h{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;background:#030304;font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif;color:#efe9df;--st:env(safe-area-inset-top)}.c14h *{margin:0}\
html:not([lang^=zh]) .c14-tx h1{font-size:22px}.c14h button{font-family:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer}.c14h button:focus-visible{outline:3px solid #fff;outline-offset:2px}.c14-sh button:focus-visible{outline-color:#fff!important}\
.c14-pic{flex:1 1 0;min-height:0;margin:var(--st) 0 -30px;background:100% 70%/contain no-repeat}\
.c14-top{position:absolute;z-index:2;left:14px;right:14px;top:calc(var(--st) + 10px);display:flex;justify-content:space-between}.c14-top button{display:flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border:0;border-radius:22px;border:1px solid rgba(239,233,223,.42);background:rgba(9,8,14,.72);color:#efe9df;font-size:17px}.c14-top i{font-style:normal;font-size:24px;line-height:1;margin-top:-3px}.c14-top b{min-width:24px;padding:0 6px;border-radius:12px;background:#efe9df;color:#12202e;font-size:16px;line-height:24px;text-align:center}\
.c14-tx{margin:0 10px 18px;padding:10px 0 14px;border:solid rgba(214,200,172,.42);border-width:1px 0}.c14-tx .r{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.c14-tx .d{font:500 50px/1.1 "Cormorant Garamond",Didot,serif;letter-spacing:.02em;font-variant-numeric:oldstyle-nums}.c14-tx h1{font:500 24px/1.3 "Noto Serif TC","Songti TC",serif;letter-spacing:.14em;margin-right:-.14em;white-space:nowrap;text-align:right;color:#efe9df}.c14-tx p+p{margin-top:2px}.c14-go.off{background:#3a3742;color:#efe9df}@media (max-width:374px){.c14-bar{gap:8px}.c14-know{padding:0 12px}.c14-go{padding:0 6px;font-size:17px}.c14-go span+span{margin-left:6px}}.c14-tx p{margin-top:8px;font-size:clamp(15px,4.2vw,18px);line-height:1.5}.c14-tx p i{margin:0 4px;font-style:normal;opacity:.7}\
.c14-ft{position:relative;z-index:2;flex:none;padding:0 18px calc(20px + env(safe-area-inset-bottom)/2)}.c14-bar{display:flex;gap:10px}.c14-know,.c14-go{min-height:58px;border:0;border-radius:29px;white-space:nowrap}.c14-know{padding:0 16px;border:1px solid rgba(239,233,223,.42);background:#0e0c14;color:#efe9df;font-size:17px}.c14-go{flex:1;padding:0 8px;background:#fdf9f4;color:#12202e;font-size:18px;font-weight:600}.c14-go span+span{margin-left:10px}.c14-go.two span{display:block;line-height:1.3}.c14-go.two span+span{margin:0;font-size:16px;font-weight:500}@media (max-width:340px){.c14h .c14-go span{display:block;line-height:1.3}.c14h .c14-go span+span{margin:0;font-size:16px}}@media (max-width:374px){html:not([lang^=zh]) .c14h .c14-go span{display:block;line-height:1.3}html:not([lang^=zh]) .c14h .c14-go span+span{margin:0;font-size:16px}}\
.c14h .c14-cd{display:block;margin:-6px 0 10px;padding:8px 16px;border-radius:22px;background:#17151d;color:#fff;text-align:center}.c14h .c14-cd .cdb-l{display:block;font-size:18px;font-weight:600;color:#fff}.c14h .c14-cd .cdb-r{display:flex;justify-content:center;gap:14px;margin-top:0}.tk-layer[data-layer=done] .tkb-wait~.tkb-cta{margin-bottom:calc(20px + env(safe-area-inset-bottom,0px))!important}.tk-layer .c14-hd .tkc-tt{flex-wrap:wrap}.c14h .c14-cd .cdb-x{display:flex;flex-direction:row;align-items:baseline;gap:4px;width:auto;height:auto;min-width:0;padding:0;border:0;background:none}.c14h .c14-cd .cdb-x b{font-size:28px;line-height:1.2;font-variant-numeric:tabular-nums;color:#fff}.c14h .c14-cd .cdb-x i{margin:0;font-style:normal;font-size:17px;color:#fff}\
.c14-shade{position:absolute;z-index:5;inset:0;background:rgba(0,0,0,.62);opacity:0;pointer-events:none;transition:opacity .28s}.c14-sh{position:absolute;z-index:6;left:0;right:0;bottom:0;max-height:calc(100% - var(--st) - 12px);overflow-y:auto;box-sizing:border-box;padding:16px 18px calc(20px + env(safe-area-inset-bottom)/2);border-radius:26px 26px 0 0;background:#17151d;color:#f3ede1;transform:translateY(102%);visibility:hidden;transition:transform .38s cubic-bezier(.32,.72,0,1),visibility 0s .38s}\
\
@media (max-height:700px){.c14-tx{margin-bottom:12px;padding:6px 0 8px}.c14-tx .d{font-size:36px;line-height:1}.c14-tx h1{font-size:21px}.c14-tx p{margin-top:2px;line-height:1.4}.c14h .c14-cd{margin:-4px 0 8px;padding:5px 16px}.c14h .c14-cd .cdb-x b{font-size:24px}}@media (prefers-reduced-motion:reduce){.c14h *{transition:none!important}}\
html:not([lang^=zh]) .c14-tx h1{letter-spacing:.02em;margin-right:0}\
.c14-must{margin:14px 0 6px;padding:14px 16px;border:1.5px solid #e06a5c;border-radius:14px}.c14-must p{margin:0 0 6px;font-size:18px;font-weight:700;color:#ffb39a}.c14-must ul{margin:0!important}.c14-time{list-style:none!important;padding:0!important}.c14-time li{display:grid;grid-template-columns:62px 1fr;gap:10px;padding:4px 0}.c14-time li::before{display:none!important}\
.c14-tl{display:block}.tkb-terms .c14-tl{line-height:1.6}\
.c14-rules{margin:8px 0 18px;padding-left:1.2em;text-align:left}.c14-rules li{margin:9px 0;font-size:18px;line-height:1.6;color:#efe7da}\
.c14-hd .tkc-tt .a,.c14-hd .tkc-tt .b{white-space:nowrap}.co-noir .c14-hd .d,.co-noir .c14-hd .t{font-size:17px!important}\
.co-noir #tk-tq{display:grid!important;grid-template-columns:1fr 48px 44px 48px;align-items:center;gap:2px 4px;margin:0 0 14px!important;padding:4px 0 12px;border:0;border-bottom:1px solid var(--q-line)}\
.tk-layer .tkb.co-noir .ticket-paper #tk-tq>:is(span,b,small){opacity:1;color:var(--q-cream)!important;-webkit-text-fill-color:var(--q-cream)}.co-noir #tk-tq>span{font:700 18px/1.3 var(--q-sans)}.co-noir #tk-tq>b{font:700 24px/1 var(--q-num);text-align:center}.co-noir #tk-tq>small{grid-column:1/-1;font-size:16px;text-align:left}\
.co-noir #tk-tq button{width:48px;height:48px;margin:0;border:1.5px solid var(--q-gold);border-radius:50%;background:none;color:var(--q-cream)!important;font:400 26px/1 var(--q-sans)}.co-noir #tk-tq button[disabled]{opacity:.35}\
.c14-sel{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center;margin:0 0 14px;padding:14px 16px 6px;border:1.5px solid var(--k);border-left-width:6px;border-radius:12px;background:#211b24;color:var(--q-cream)}.c14-sel b{display:block;font:600 25px/1.3 var(--q-serif)}.c14-sel div span{font-size:17px;color:var(--k)}.c14-sel strong{font:700 22px/1.2 var(--q-num)}.c14-sel button{grid-column:1/-1;justify-self:start;min-height:44px;padding:0;border:0;background:none;color:var(--q-gold)!important;font:400 17px/1.2 var(--q-sans)}\
.c14-tk{overflow:hidden;padding:0!important;border:0!important;border-radius:20px!important;background:var(--b14-pn)!important;color:var(--b14-ink)!important}\
.c14-tk .ph{position:relative;height:230px;background:var(--b14-in)}.c14-tk .ph img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 24%}.c14-tk .ph::after{content:"";position:absolute;inset:40% 0 0;background:linear-gradient(transparent,rgba(3,3,4,.86))}\
.c14-tk .tt{position:absolute;z-index:1;left:20px;bottom:14px;color:#fff}.c14-tk .tt span{display:block;font:400 32px/1.1 "Bodoni Moda",Didot,serif}.c14-tk .tt b{font:600 24px/1.35 "Noto Serif TC","Songti TC",serif}\
.c14-tk .bd{padding:16px 20px 14px;border-top:8px solid var(--k)}.c14-tk .tn b{display:block;font:700 34px/1.2 "Noto Serif TC","Songti TC",serif;color:var(--b14-gold)}.c14-tk .tn span{font-size:18px;color:var(--b14-soft)}\
.c14-tk .gr{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 10px;padding:12px 0;border:solid var(--b14-line);border-width:1px 0}.c14-tk .gr p{margin:0}.c14-tk .gr b{display:block;font:700 25px/1.2 Inter,-apple-system,sans-serif}.c14-tk .gr span{font-size:17px;color:var(--b14-soft)}.c14-tk .ve{margin:0;font-size:18px;font-weight:600}\
.c14-tk .cut{position:relative;height:0;border-top:2px dashed var(--b14-edge)}.c14-tk .cut::before,.c14-tk .cut::after{content:"";position:absolute;top:-13px;width:24px;height:24px;border-radius:50%;background:var(--b14-bg)}.c14-tk .cut::before{left:-13px}.c14-tk .cut::after{right:-13px}\
.c14-tk .st{padding:20px;text-align:center}.c14-tk .c14-qr{display:block;width:min(230px,70%);margin:0 auto;padding:12px;border:0;border-radius:14px;background:#fff}.c14-tk .c14-qr canvas{display:block;width:100%;height:auto;aspect-ratio:1}.c14-tk .st p{margin:12px 0 0;font-size:17px;color:var(--b14-soft)}\
.tk-layer[data-layer=pass]:has(.c14-tk){background:var(--b14-bg)!important}.tk-layer[data-layer=pass]:has(.c14-tk) .tk-perkbox{font-size:17px}.tk-layer[data-layer=pass]:has(.c14-tk) .tk-perkbox li{font-size:17px!important;line-height:1.7}.aw-cb .cb-ph.c14-ph{aspect-ratio:1/1.12}.aw-cb .cb-ph.c14-ph img{object-position:50% 20%}.aw-cb .cb-ph.c14-ph+.cb-st{background:var(--b14-pn)}.c14-ph::after{content:"";position:absolute;inset:55% 0 0;background:linear-gradient(transparent,rgba(3,3,4,.88))}.c14-pt{position:absolute;z-index:1;left:20px;bottom:18px;color:#fff}.c14-pt span{display:block;font:400 44px/1.1 "Bodoni Moda",Didot,serif}.c14-pt b{font:600 28px/1.35 "Noto Serif TC","Songti TC",serif}.aw-tw,.cb-k,.bd2>.k{display:none!important}.c14-tk .bd .nm{margin:0 0 4px;color:var(--b14-soft);font-size:17px;line-height:1.4}.tk-qrs.c14-q .tk-v2z .bx canvas{left:5%!important;top:5%!important;width:90%!important;height:90%!important}.c14-shut{margin:0;padding:16px;color:#a39b8e;font-size:17px;text-align:center}.tk-layer:is([data-layer="pass"],[data-layer="wallet"]) .tk-bar .c{visibility:hidden}.tk-layer .tk-bar .r{min-width:44px;font-size:22px}html :is(.tk-layer,.tk-sheet) .tk-msg{font-size:16px;line-height:1.5}.c14-st{padding:26px 0}.c14-st b{display:block;font-size:28px}.c14-st span{font-size:18px}.c14-tk.is-used,.c14-tk.is-out{filter:grayscale(.9) brightness(.8)}';
    document.head.appendChild(s);
  }
  /* 2/14 頁面的英文（英文手機自動換；中文手機不動） */
  var C14_EN = {
    "出道十年": "10 years on", "首場演唱會": "First concert", "出道十年 首場演唱會": "10\u00a0years\u00a0on, first\u00a0concert", "CHANCE 出道十年 首場演唱會": "CHANCE: 10\u00a0years\u00a0on, first\u00a0concert",
    "返回": "Back", "我的票": "My tickets", "沒有": "Not included", "看票種": "See tickets", "和成晞一對一 60 秒": "60 seconds one-to-one with Chance", "拍照、簽名、聊天、握手": "Photo, autograph, chat, handshake", "60 秒包含換人約 10 秒": "Includes about 10 seconds to change over", "特卡、海報": "Special card, poster",
    "你已經有這張票了": "You already have this ticket", "1V1 席每個帳號限 1 張": "1V1: 1 per account", "1V1 席每個帳號限 1 張。": "1V1: 1 per account.", "買 1V1 席": "Buy 1V1", "買 前區": "Buy Front Standing", "買 後區": "Buy Back Standing",
    "銀行還沒回覆這筆付款。請等 1 分鐘再按一次「付款」，會先幫你查有沒有扣到，不會重複扣款。": "Your bank has not replied yet. Wait 1 minute, then tap Pay again. We check first, so you will not be charged twice.",
    "網路斷了，正在確認有沒有付成功，先別再付。": "Connection lost. Checking your payment, please do not pay again.",
    "正在付款，請等一下，不要關掉。": "Payment in progress. Please wait and keep this open.",
    
    "你買哪一種票，拿到的就是哪一種票。我們不會自動幫你換成別種票。": "The ticket type you buy is the ticket type you get. We never switch you to another type automatically.",
    
    "買票要先登入。請填真實姓名和手機號碼，只用在這場活動的現場核對。": "Please sign in before you buy. Use your real name and phone number; they are only used for checks at this event.",
    
    
    "按下付款時，系統會先鎖住你的名額，才向銀行刷卡。沒有鎖到就不會刷卡，請重新選票。": "When you tap Pay, we lock your place first and only then charge your card. If we cannot lock it, your card is not charged; please choose your ticket again.",
    
    
    
    
    
    "這張票付了兩次": "You paid twice for this ticket", "先付的那筆已經出票，請到「我的票」看。這一筆會全額退款，不用再付。": "Your first payment went through and your ticket is in My tickets. This second payment will be refunded in full. No need to pay again.", 
    "1V1 席每個帳號限 1 張，你已經有 1 張了（含付款中的訂單）。還沒建立付款，不會扣款。": "1V1 is limited to 1 per account, and you already have 1 (including orders being paid). You have not been charged.", "1V1 席每個帳號限 1 張。還沒建立付款，不會扣款。": "1V1 is limited to 1 per account. You have not been charged.",
    "這張票你已經在另一個視窗付好了，請到「我的票」看。這次沒有扣款。": "You already paid for this ticket in another window. See My tickets. You have not been charged this time.", "你在另一個視窗開了新的付款，請在那邊付。這裡沒有扣款。": "You started a new payment in another window. Please pay there. You have not been charged here.",
    "NUZONE（統創企業大樓 2F）": "NUZONE (2F, Uni-Innovation Landmark)", "臺北市大安區市民大道三段 198 號 2 樓": "2F, No. 198, Sec. 3, Civic Blvd., Da'an Dist., Taipei",
    "進場": "Doors", "起分批進場": "First entry", "每個帳號最多 5 張": "Up to 5 per account", "開始": "Starts", "選擇票種": "Choose your ticket", "全場站立，不選座位。": "All standing. No seat selection.", "三種票・全場站立・不選座位": "3 ticket types · all standing",
    "1V1 席": "1V1", "前區": "Front Standing", "後區": "Back Standing", "購買 1V1 席": "Buy 1V1", "購買 前區": "Buy Front Standing", "購買 後區": "Buy Back Standing", "更換票種": "Change ticket",
    "15:40 進場・舞台前方": "Doors 15:40 · in front of the stage", "17:00 進場・站前區": "Doors 17:00 · front area", "17:10 進場・站後區": "Doors 17:10 · back area",
    "看最後 10 分鐘試音": "Watch the last 10 minutes of soundcheck", "15:50 起一對一，每人 60 秒（互動約 50 秒，換人約 10 秒）：拍照、簽名、聊天、握手": "One-to-one from 15:50, 60 seconds each (about 50 together, 10 to change over): photo, autograph, chat, handshake", "特卡基本款＋海報": "Special card (standard) + poster", "散場和成晞擊掌": "High-five with Chance on the way out", "全場大合照": "Group photo with everyone", "看整場演出": "The full show", "特卡 2 張": "2 special cards", "張數待定": "Quantity to be announced", "進場看演出": "Entry to the show",
    "演唱會資訊": "Concert info", "當天時間": "Schedule", "地點": "Venue", "站位": "Standing", "大合照": "Group photo", "有問題": "Questions", "請寫信到": "Email us at",
    "1V1 席進場，看最後 10 分鐘試音": "1V1 doors, last 10 minutes of soundcheck", "1V1 開始，每人 60 秒（互動約 50 秒，換人約 10 秒）": "One-to-one starts, 60 seconds each (about 50 together, 10 to change over)", "前區進場": "Front area entry", "後區進場": "Back area entry", "演出開始": "Show starts", "演出結束；1V1 席和前區散場擊掌": "Show ends; high-five for 1V1 and Front",
    "演出最後，全場一起拍大合照。": "At the end, we take a group photo with everyone.",
    "購票須知": "Ticket terms", "買票前一定要知道": "Before you buy", "閱讀完整購票須知 ›": "Read the full ticket terms ›", "公告日期：測試版，還沒正式公告": "Published: test version, not announced yet",
    
    
    
    
    
    "票種與內容": "Tickets", "進場與站位": "Entry and standing", "本場全程站立，不選座位，票上沒有座位號碼，也不排序號。": "The whole show is standing. There are no seat numbers on tickets and no queue numbers.", "進場順序：1V1 席 15:40、前區 17:00、後區 17:10。": "Entry order: 1V1 15:40, Front 17:00, Back 17:10.", "1V1 席做完 1V1 後留在場內，站在舞台前方等開演。「站最前面」是指舞台前方這一區，不保證第一排。": "After one-to-one, 1V1 ticket holders stay inside and stand in the area right in front of the stage. This area is the very front, but the first row is not guaranteed.", "進場時掃 QR 換手環，三種票的手環顏色不同，請戴到散場。": "Your QR is scanned at entry and you get a wristband. Each ticket type has its own colour. Please wear it until the end.", "需要輪椅或其他協助，請在購票前先寫信給我們。": "If you need wheelchair access or other help, please email us before you buy.",
    "1V1（只有 1V1 席）": "One-to-one (1V1 tickets only)", "15:50 開始，先到先排，不用抽號碼。": "Starts at 15:50. First come, first served; no number draw.", "每人 60 秒：互動約 50 秒，換人約 10 秒。這段時間可以拍照、簽名、聊天、握手，順序和內容自己安排，時間到就換下一位。": "60 seconds each: about 50 seconds together and 10 to change over. Use the time for a photo, autograph, chat or handshake as you like; when time is up, it is the next person's turn.", 
    "特卡、海報與擊掌": "Cards, poster and high-five", 
    "購票與付款": "Buying and paying", "每個帳號最多買 5 張，三種票合計（付款中的訂單、轉讓出去的票也算）。票會寄到同一個 Email，也會放進「我的票」。": "Up to 5 tickets per account, all ticket types together (orders being paid and tickets you transferred away also count). Tickets are emailed to you and saved in My tickets.", "請填真實姓名和手機號碼，只用在這場活動的現場核對。": "Please enter your real name and mobile number. They are only used for checks at this event.", "超過時間才付款成功：同一種票的名額還夠就照常出票；不夠就不出票，全額退款，不會改成別種票。": "If payment goes through late: you still get your tickets if that ticket type has enough left. If not, no ticket is issued and you get a full refund; we never switch you to another ticket type.",
    "入場": "Entry", "憑「我的票」或門票信裡的 QR 入場，一個 QR 只能一個人入場。": "Enter with the QR in My tickets or in your ticket email. One QR admits one person.", "1V1 可以拍照。演出進行中能不能拍照、錄影，以現場公告為準。": "Photos are allowed during one-to-one. Whether you can take photos or video during the show will be announced at the venue.",
    "退票、換票與轉讓": "Refunds, exchanges and transfers", "票可以在「我的票」轉讓給朋友。朋友要在 2/14 14:45 前按下收票，才算完成。完成後，你的 QR 會失效，朋友用自己的 QR 入場，不用核對你的姓名。": "You can transfer a ticket in My tickets. Your friend must accept it before 14:45 on Feb 14. Once they accept, your QR stops working and they enter with their own QR; your name is not checked.", 
    "主辦單位": "Organiser", "名稱：夏米爾企業社": "Name: 夏米爾企業社", "統一編號：38472654": "Tax ID: 38472654", "地址：臺北市中正區懷寧街 76 號": "Address: No. 76, Huaining St., Zhongzheng Dist., Taipei", "聯絡信箱：heartbeats0693@gmail.com": "Contact: heartbeats0693@gmail.com",
    "入場須知": "Entry rules", "購票成功後，入場 QR 會馬上出現在「我的票」，門票信裡也有。": "Your entry QR appears in My tickets as soon as you buy, and in your ticket email.", "進場時間：1V1 席 15:40、前區 17:00、後區 17:10。": "Doors: 1V1 15:40, Front 17:00, Back 17:10.", "全場站立，同一區先到先站，晚到不保留位置。": "All standing. First come, first served within each area; places are not held for late arrivals.", "掃 QR 後換手環，請戴到散場。": "After your QR is scanned you get a wristband. Please wear it until the end.", "現場可能會核對購票姓名和手機後 4 碼。朋友轉讓給你的票，看 QR 就可以。": "We may check the buyer's name and the last 4 digits of the mobile number. For a ticket a friend transferred to you, the QR is enough.", "票可以轉讓給朋友。轉讓連結 10 分鐘內有效，最晚 2/14 14:45 前收下。朋友收下後，你的 QR 才會失效。": "You can transfer a ticket to a friend. The link works for 10 minutes, and they must accept before 14:45 on Feb 14. Your QR stops working only once they accept.", "會場訊號不好的話，進場前先打開這張票。": "In case of weak signal at the venue, open this ticket before you go in.", "知道了": "Got it", "還沒收到這筆付款，填好的資料都還在。剛剛已經付了的話，請等一下，幾秒內會自動跳到你的票；還沒付，再按一次「保留並填卡」。": "We have not received this payment yet. Your details are still here. If you just paid, please wait a few seconds and your ticket will appear. If not, tap Hold and pay again.",
    "點一下放大，給工作人員掃描": "Tap to enlarge for staff to scan", "登入後才能購票": "Sign in to buy tickets", "登入並購票": "Sign in", "已售完 · 我的票": "Sold out · My tickets", "已售完": "Sold out", "尚未開賣": "Not on sale yet"
  };
  function c14T(s) {
    var t = String(s).trim(); if (!t) return s; var m, o = C14_EN[t];
    if (!o && (m = /^限量 (\d+) 張$/.exec(t))) o = "Limited to " + m[1];
    if (!o && (m = /^剩 (\d+) 張$/.exec(t))) o = m[1] + " left";
    if (!o && (m = /^(1V1 席|前區|後區)( ×\d+)$/.exec(t))) o = C14_EN[m[1]] + m[2];
    if (!o && (m = /^(NT\$[\d,]+) 起$/.exec(t))) o = m[1] + " & up";
    if (!o && (m = /^(\d+\/\d+\/\d+)（([日一二三四五六])）(\d\d:\d\d)$/.exec(t))) o = m[1] + " (" + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]["日一二三四五六".indexOf(m[2])] + ") " + m[3];
    if (!o && (m = /^(\d+\/\d+)\((\w{3})\)\s*(\d\d:\d\d.*)$/.exec(t))) o = m[1] + " (" + m[2] + ") " + m[3];
    return o ? String(s).replace(t, o) : s;
  }
  (function () {
    if (!sxEN()) return; var ob, R = "#screen-merch,.tk-layer,.tk-sheet";
    var run = function () { ob.disconnect(); document.querySelectorAll(R).forEach(function (r) { var w = document.createTreeWalker(r, 5), n; while (n = w.nextNode()) { if (n.nodeType === 3) { var v = c14T(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } else if (n.hasAttribute("aria-label")) { var a = n.getAttribute("aria-label"), b = c14T(a); if (a !== b) n.setAttribute("aria-label", b); } } }); on(); };
    var on = function () { ob.observe(document.body, { childList: true, subtree: true, characterData: true }); }, q = 0;
    ob = new MutationObserver(function () { if (q) return; q = 1; queueMicrotask(function () { q = 0; run(); }); }); on();
  })();
  function bt(ev) { return (ev && BUY_TEXT[ev.id]) || BUY_TEXT._default; }
  /* B345T：分批入場、自由選位（CÉON 10/29 17:39 原文）。只掛在指定場次；其他場次沒有這段。
     meet-test＝生日會的測試替身（NT$30），掛同一份規則讓 CÉON 在 test 版真機測完整流程。報到時間、叫號、保留席未定，不寫死。 */
  var ENTRY_1227 = {
    short: ["依購票順序分批入場，自由選位", "每批 10 人，進場後自行選擇現場空位。"],
    co: { title: "入場與選位", items: ["依付款完成順序，每 10 人一批，依序入場選位。", "如錯過自己的入場批次，報到後將跟隨當時的隊伍入場，選擇剩餘空位。", "請勿替尚未入場的朋友佔位。想坐一起的朋友，可一起等較後的批次入場。", "報到時間與叫號方式將另行公告。"] },
    terms: { title: "入場與座位安排", items: ["本活動依付款完成順序安排入場，每 10 人為一批，並依序進場。入場後可自行選擇現場尚未被選擇的開放座位。", "請依公告時間完成報到並留意叫號。如錯過自己的入場批次，仍可憑有效票券入場；完成報到後，請依工作人員指示，跟隨當時的隊伍入場，選擇剩餘空位。錯過批次者不另保留原本的優先選位順序。", "請勿以物品替尚未入場的人佔位。希望坐在一起的朋友，可選擇一起等候較後的入場批次，再從當時剩餘的座位中選擇。", "部分座位可能因無障礙需求、攝影、工作人員或場地安排而保留，請依現場標示與工作人員引導入座。"] }
  };
  var ENTRY_RULES = { "meet-20261227": ENTRY_1227, "meet-test": ENTRY_1227 };
  /* 選位（CÉON 11/05）：場次開了選位就是對號入座，分批入場、自由選位的說明不適用 */
  var ENTRY_SEAT = {
    short: ["對號入座，購票時選位", "票面會顯示你的座位，到場依座位入座。"],
    co: { title: "入場與座位", items: ["座位在購票時選定，票面和門票信都會顯示。", "活動當天憑入場 QR 入場，依票面座位入座。", "轉讓時座位跟著票走；退票後座位會重新開放。", "輪椅席不開放線上選位，請聯繫主辦。"] },
    terms: { title: "入場與座位安排", items: ["本活動為對號入座，座位於購票時選定，並顯示於票面與門票信。", "從第一次點選座位起，請在 10 分鐘內按「前往付款」。按之前都能更換座位，更換不會重新計時；時間到座位自動放掉，不會扣款，可以重新選位。", "按「前往付款」後，請在 5 分鐘內完成付款；逾時未完成付款，座位會開放給其他人。", "逾時才完成付款且原座位已被購買時，系統自動改派最近的空位，並於票面與門票信註明；若已無空位，該筆不出票並全額退款。", "轉讓時座位隨票轉移；退票後座位重新開放。", "付款後不能更換座位。", "輪椅席不開放線上選位，請聯繫主辦。"] }
  };
  function entryOf(ev) { if (ev && ev.seatMap) return ENTRY_SEAT; return (ev && ENTRY_RULES[ev.id]) || null; }
  function entryStep1HTML(ev) {
    var E = entryOf(ev); if (!E) return "";
    return '<section class="la-entry" aria-label="' + esc(E.short[0]) + '"><p class="la-entry-h">' + esc(E.short[0]) + '</p><p class="la-entry-l">' + esc(E.short[1]) + '</p></section>';
  }
  function entryCoHTML(ev) {
    var E = entryOf(ev); if (!E) return "";
    return '<div class="tkc-entry"><div class="tkc-entry-h">' + esc(E.co.title) + '</div><ul>' + E.co.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
  }
  function entryTermsHTML(ev) {
    var E = entryOf(ev); if (!E) return "";
    var hn = seatHold(ev); return '<div class="pt">' + esc(E.terms.title) + '</div><ul>' + E.terms.items.map(function (x) { return '<li>' + esc(hn ? x.replace("請在 5 分鐘內完成付款", "請在 " + hn + " 分鐘內完成付款") : x.replace("請在 5 分鐘內完成付款", "請盡快完成付款")) + '</li>'; }).join("") + '</ul>';
  }
  function asset(p) {
    /* 僅替換交接包中的兩張預設佔位圖；後台日後設定其他圖片時沿用新圖。 */
    if (p === "shop-assets/merch-1227/a3-poster-set.jpg") p = "shop-assets/merch-1227/poster-concept-b.jpg?v=2";
    if (p === "shop-assets/merch-1227/a3-set-no6-card.jpg") p = "shop-assets/merch-1227/poster-card-concept-b.jpg?v=2";
    return (C.base || "") + p;
  }

  var ICON = {
    crown: '<path d="M3.5 8.5l4.2 3.6L12 5l4.3 7.1 4.2-3.6-1.8 10H5.3z"/><path d="M5.6 20.5h12.8"/>',
    bow: '<path d="M12 12L4 7.2v9.6z"/><path d="M12 12l8-4.8v9.6z"/><circle cx="12" cy="12" r="1.9"/>',
    people: '<circle cx="9" cy="8.2" r="3.1"/><path d="M3.2 19.5c.4-3.4 2.8-5.4 5.8-5.4s5.4 2 5.8 5.4"/><circle cx="17" cy="9.4" r="2.4"/><path d="M15.6 14.4c2.8 0 4.8 1.6 5.2 4.6"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 9.8h17M8 3v4M16 3v4"/>',
    pin: '<path d="M12 21s-6.6-5.9-6.6-11.1a6.6 6.6 0 0113.2 0C18.6 15.1 12 21 12 21z"/><circle cx="12" cy="9.9" r="2.3"/>',
    star: '<path d="M12 3.8l2.5 5.1 5.6.8-4.1 4 1 5.6-5-2.7-5 2.7 1-5.6-4.1-4 5.6-.8z"/>',
    camera: '<rect x="3" y="7" width="18" height="13" rx="2.2"/><path d="M8.5 7l1.6-2.6h3.8L15.5 7"/><circle cx="12" cy="13.4" r="3.4"/>',
    pen: '<path d="M4.5 19.5l3.6-.8 10.6-10.6-2.8-2.8L5.3 15.9z"/><path d="M14.2 7l2.8 2.8"/>',
    diamond: '<path d="M6.5 4.5h11l3.3 4.8L12 20 3.2 9.3z"/><path d="M3.2 9.3h17.6M9 4.5l3 15.5 3-15.5"/>',
    gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8M12 8.5v12"/><path d="M12 8.5S10.6 4 8 4.6c-2.2.5-1 3.9 4 3.9zM12 8.5s1.4-4.5 4-3.9c2.2.5 1 3.9-4 3.9z"/>',
    play: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.2"/><path d="M10 9l5 3-5 3z"/>',
    mic: '<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M5.8 11.5a6.2 6.2 0 0012.4 0M12 17.8v2.7"/>',
    cup: '<path d="M6 7.5h12l-1.4 12.5H7.4z"/><path d="M5 7.5h14M9.5 7.5L11 3.5"/>',
    hand: '<path d="M8 12.5V6.2a1.4 1.4 0 012.8 0v5M10.8 11V4.9a1.4 1.4 0 012.8 0V11M13.6 11V5.9a1.4 1.4 0 012.8 0v7.4M8 12.5l-1.7-1.8a1.5 1.5 0 00-2.2 2l3.6 4.5c1.2 1.6 3 2.4 5 2.4h.6c2.8 0 4.9-2.3 4.9-5.1v-2.2a1.4 1.4 0 00-2.8 0"/>',
    check: '<path d="M6 12.5l4 4 8-9"/>',
    chev: '<path d="M9.5 6l6 6-6 6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>'
  };
  function ic(n, cls) { return '<svg class="' + (cls || "bi") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || ICON.star) + '</svg>'; }
  function tierIcon(t) { var k = (t && t.key) || ""; return k === "vvip" ? "crown" : k === "vip" ? "bow" : "people"; }
  function perkIcon(p) {
    p = String(p);
    if (/餐|飲料|爆米花/.test(p)) return "cup"; if (/一對一/.test(p)) return "star"; if (/合照|拍照/.test(p)) return "camera"; if (/簽名|海報/.test(p)) return "pen";
    if (/優先|Priority|入場/.test(p)) return "diamond"; if (/語音/.test(p)) return "mic"; if (/MV|首播/.test(p)) return "play";
    if (/餐|飲料|爆米花/.test(p)) return "cup"; if (/擊掌/.test(p)) return "hand"; if (/拍立得|限定|抽獎|周邊/.test(p)) return "gift";
    return "star";
  }
  function perkShort(p) {
    p = String(p);
    var par = /[（(]([^）)]+)[）)]/.exec(p);
    if (/^含餐/.test(p) && par) return par[1].replace(/＋/g, "+");
    if (/MV/.test(p)) return "MV 首播";
    return p.replace(/[（(][^）)]*[）)]/g, "").trim();
  }
  function num3(n) { return ("00" + n).slice(-3); }
  function nt(n) { return "NT$" + Number(n || 0).toLocaleString("en-US"); }
  function tierLeft(t) { return t.left != null ? t.left : Math.max(0, (t.cap || 0) - (t.sold || 0)); }
  function tierBuyable(ev, t) { return !!(ev.onSale !== false && t.onSale && tierLeft(t) > 0); }   /* B434T：不限每人張數，買過也照常可買 */
  function buyEv() { return eventById(S.buyEv) || buyEvent(S.buyEv) || upcoming().filter(function (e) { return e.tiers && e.tiers.length; })[0] || null; }
  function selTier(ev) { if (!ev || !S.buySel) return null; return (ev.tiers || []).filter(function (t) { return t.key === S.buySel; })[0] || null; }

  function buyBar(backLabel, center, right) {
    return '<div class="tk-bar tkb-bar"><button data-act="back" class="tk-back" aria-label="返回' + esc(backLabel ? "（" + backLabel + "）" : "") + '"><span class="chev">‹</span>返回</button><div class="c">' + esc(center) + '</div>' +
      (right || '<button class="r" disabled style="opacity:0"></button>') + '</div>';
  }
  /* B250T：還沒開賣（而且我沒有這場的票）→ 不放日期、地點、價格、福利、須知 */
  function preSale(ev) { var ts = (ev && ev.tiers) || []; return !!ev && (ev.onSale === false || !ts.some(function (t) { return t.onSale; })) && !ts.every(function (t) { return t.left === 0; }); }
  function heroHTML(ev) {
    var T = bt(ev), d = tw(ev.startAt), mmdd = d ? (d.getUTCMonth() + 1) + "." + ("0" + d.getUTCDate()).slice(-2) : "";
    if (preSale(ev)) return '<div class="tkb-hero"><img src="' + esc(asset(BUY_TEXT.assets.hero)) + '" alt="" decoding="async"><div class="tkb-hero-fade"></div>' +
      '<div class="tkb-hero-tx"><div class="k">' + esc(T.kicker) + '</div><div class="t">' + T.title.map(esc).join("<br>") + '</div></div></div>' +
      /* B255T：尚未開賣也要看得到時間地點，而且要大 */
      (ev.startAt || ev.venue ? '<div class="tkb-pre">' +
        (ev.startAt ? '<div class="dt"><b>' + esc(mmdd) + '</b><span>' + esc(wk(ev.startAt)) + '<i></i>' + esc(hm(ev.startAt)) + '</span></div>' : '') +
        (ev.venue ? '<div class="vn">' + ic("pin") + '<span>' + esc(ev.venue) + (T.city === "TAIPEI" ? ' · 台北' : '') + '</span></div>' : '') +
      '</div>' : '');
    return '<div class="tkb-hero"><img src="' + esc(asset(BUY_TEXT.assets.hero)) + '" alt="" decoding="async"><div class="tkb-hero-fade"></div>' +
      '<div class="tkb-hero-tx"><div class="k">' + esc(T.kicker) + '</div><div class="t">' + T.title.map(esc).join("<br>") + '</div>' +
      '<div class="d"><b>' + esc(mmdd) + '</b><span>' + esc(T.city) + '</span></div><div class="g">' + esc(T.tag) + '</div></div></div>';
  }
  function summaryHTML(ev) {
    var cap = ev.capacity || (ev.tiers || []).reduce(function (a, t) { return a + (t.cap || 0); }, 0);
    return '<div class="tkb-sum">' +
      '<div>' + ic("cal") + '<p><b>' + esc(md(ev.startAt)) + ' ' + esc(hm(ev.startAt)) + '</b><span>（' + esc(wk(ev.startAt)) + '）</span></p></div>' +
      '<div>' + ic("pin") + '<p><b>' + esc(ev.venue || "—") + '</b><span>' + esc(bt(ev).city === "TAIPEI" ? "台北" : bt(ev).city) + '</span></p></div>' +
      '<div>' + ic("people") + '<p><b>' + esc(cap) + ' 席</b><span>限定</span></p></div></div>';
  }
  function chipsHTML(t, n) { return '<div class="tkb-chips">' + (t.perks || []).slice(0, n || 3).map(function (p) { return '<span>' + esc(perkShort(p)) + '</span>'; }).join("") + '</div>'; }
  function tierRow(ev, t) {
    if (preSale(ev)) return '<div class="tkb-row off cx-pre"><div class="ib">' + ic(tierIcon(t)) + '</div><div class="mid"><div class="nm">' + esc(t.name) + '</div><div class="meta">' + esc(t.cap || "") + ' 席</div><em>' + esc(saleShort(sxEN())) + '</em></div></div>';
    var left = tierLeft(t), ok = tierBuyable(ev, t), sel = S.buySel === t.key && ok;
    var state = left === 0 ? '<em>已售完</em>' : (!t.onSale || ev.onSale === false) ? '<em>' + esc(saleShort(sxEN())) + '</em>' : '';
    return '<div class="tkb-row' + (sel ? " sel" : "") + (ok ? "" : " off") + (t.key === "vvip" ? " vv" : "") + '" data-act="' + (ok ? "tier-sel" : "tier-info") + '" data-tier="' + esc(t.key) + '" role="radio" aria-checked="' + (sel ? "true" : "false") + '" tabindex="0">' +
      '<div class="ib">' + ic(tierIcon(t)) + '</div>' +
      '<div class="mid"><div class="nm">' + esc(t.name) + (t.key === "vvip" ? '<i class="lim">LIMITED</i>' : '') + '</div>' +
      '<div class="meta">剩 ' + esc(left) + ' 席 · 編號 ' + num3(t.numFrom) + '–' + num3(t.numTo) + '</div>' + state + '</div>' +
      '<div class="rt"><div class="pr">' + nt(t.price) + '</div><span class="rd"></span></div>' + chipsHTML(t, 3) +
      '<button class="more" data-act="tier-info" data-tier="' + esc(t.key) + '" aria-label="查看 ' + esc(t.name) + ' 完整內容">詳情 ' + ic("chev", "bi s") + '</button></div>';
  }
  /* ════════ B281T：CHANCE 生日會票券頁（LA 版） ════════ */
  var LA_QR = '<svg class="la-qr-svg" viewBox="0 0 20 18.6" xmlns="http://www.w3.org/2000/svg" fill="#141210" shape-rendering="crispEdges"><path d="M0 0h7v7h-7z M1 1v5h5v-5z" fill-rule="evenodd"/><rect x="2" y="2" width="3" height="3"/><path d="M13 0h7v7h-7z M14 1v5h5v-5z" fill-rule="evenodd"/><rect x="15" y="2" width="3" height="3"/><path d="M0 11.6h7v7h-7z M1 12.6v5h5v-5z" fill-rule="evenodd"/><rect x="2" y="13.6" width="3" height="3"/><rect x="8" y="0" width="1.04" height="1.04"/><rect x="10" y="0" width="1.04" height="1.04"/><rect x="11" y="0" width="1.04" height="1.04"/><rect x="8" y="1" width="1.04" height="1.04"/><rect x="11" y="1" width="1.04" height="1.04"/><rect x="9" y="2" width="1.04" height="1.04"/><rect x="10" y="2" width="1.04" height="1.04"/><rect x="8" y="3" width="1.04" height="1.04"/><rect x="11" y="3" width="1.04" height="1.04"/><rect x="8" y="4" width="1.04" height="1.04"/><rect x="9" y="4" width="1.04" height="1.04"/><rect x="11" y="4" width="1.04" height="1.04"/><rect x="9" y="5" width="1.04" height="1.04"/><rect x="8" y="6" width="1.04" height="1.04"/><rect x="9" y="6" width="1.04" height="1.04"/><rect x="10" y="6" width="1.04" height="1.04"/><rect x="8" y="11.6" width="1.04" height="1.04"/><rect x="9" y="11.6" width="1.04" height="1.04"/><rect x="12" y="11.6" width="1.04" height="1.04"/><rect x="13" y="11.6" width="1.04" height="1.04"/><rect x="15" y="11.6" width="1.04" height="1.04"/><rect x="16" y="11.6" width="1.04" height="1.04"/><rect x="19" y="11.6" width="1.04" height="1.04"/><rect x="8" y="12.6" width="1.04" height="1.04"/><rect x="9" y="12.6" width="1.04" height="1.04"/><rect x="11" y="12.6" width="1.04" height="1.04"/><rect x="12" y="12.6" width="1.04" height="1.04"/><rect x="13" y="12.6" width="1.04" height="1.04"/><rect x="15" y="12.6" width="1.04" height="1.04"/><rect x="16" y="12.6" width="1.04" height="1.04"/><rect x="18" y="12.6" width="1.04" height="1.04"/><rect x="19" y="12.6" width="1.04" height="1.04"/><rect x="8" y="13.6" width="1.04" height="1.04"/><rect x="11" y="13.6" width="1.04" height="1.04"/><rect x="14" y="13.6" width="1.04" height="1.04"/><rect x="15" y="13.6" width="1.04" height="1.04"/><rect x="16" y="13.6" width="1.04" height="1.04"/><rect x="17" y="13.6" width="1.04" height="1.04"/><rect x="18" y="13.6" width="1.04" height="1.04"/><rect x="8" y="14.6" width="1.04" height="1.04"/><rect x="9" y="14.6" width="1.04" height="1.04"/><rect x="10" y="14.6" width="1.04" height="1.04"/><rect x="13" y="14.6" width="1.04" height="1.04"/><rect x="14" y="14.6" width="1.04" height="1.04"/><rect x="17" y="14.6" width="1.04" height="1.04"/><rect x="18" y="14.6" width="1.04" height="1.04"/><rect x="19" y="14.6" width="1.04" height="1.04"/><rect x="8" y="15.6" width="1.04" height="1.04"/><rect x="10" y="15.6" width="1.04" height="1.04"/><rect x="11" y="15.6" width="1.04" height="1.04"/><rect x="12" y="15.6" width="1.04" height="1.04"/><rect x="15" y="15.6" width="1.04" height="1.04"/><rect x="16" y="15.6" width="1.04" height="1.04"/><rect x="19" y="15.6" width="1.04" height="1.04"/><rect x="8" y="16.6" width="1.04" height="1.04"/><rect x="9" y="16.6" width="1.04" height="1.04"/><rect x="12" y="16.6" width="1.04" height="1.04"/><rect x="13" y="16.6" width="1.04" height="1.04"/><rect x="15" y="16.6" width="1.04" height="1.04"/><rect x="16" y="16.6" width="1.04" height="1.04"/><rect x="17" y="16.6" width="1.04" height="1.04"/><rect x="18" y="16.6" width="1.04" height="1.04"/><rect x="19" y="16.6" width="1.04" height="1.04"/><rect x="8" y="17.6" width="1.04" height="1.04"/><rect x="11" y="17.6" width="1.04" height="1.04"/><rect x="12" y="17.6" width="1.04" height="1.04"/><rect x="13" y="17.6" width="1.04" height="1.04"/><rect x="16" y="17.6" width="1.04" height="1.04"/><rect x="17" y="17.6" width="1.04" height="1.04"/><rect x="19" y="17.6" width="1.04" height="1.04"/></svg>';
  function laIc(n) {
    if (n === "pin") return '<svg viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 18.6s-6.2-5.6-6.2-10.4a6.2 6.2 0 0112.4 0C14.2 13 8 18.6 8 18.6z"/><circle cx="8" cy="8.2" r="2.2"/></svg>';
    if (n === "ne") return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 12.5L12.5 3.5M5.5 3.5h7v7"/></svg>';
    return '<svg viewBox="0 0 28 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9h23M18 2l7 7-7 7"/></svg>';
  }
  function laState(ev) {
    var ts = ev.tiers || [];
    return { solo: isSolo(ev), pre: preSale(ev),
      soldOut: !!ts.length && ts.every(function (t) { return tierLeft(t) === 0; }),
      notOpen: !ts.some(function (t) { return t.onSale; }) || ev.onSale === false };
  }
  /* B441T（CÉON 11/06 定稿 Figma 221:63）：購票封面，字都是真的文字，照片用 CSS 裁切成 8 格（只下載一張圖） */
  function laCoverOn(ev) { var I = bt(ev).info; return !!(I && I.key); }
  function laCoverHTML(ev) {
    var T = bt(ev), k = T.info.key, d = tw(ev.startAt), mo = d ? d.getUTCMonth() + 1 : "", da = d ? ("0" + d.getUTCDate()).slice(-2) : "";
    var cells = [[18, 18, 2.05, 2.3], [106.7, 18, 90.75, 2.3], [106.7, 132.7, 90.75, 117], [195.4, 132.7, 179.45, 117, 1], [284.2, 132.7, 268.15, 117], [18, 247.4, 2.05, 231.7], [106.7, 247.4, 90.75, 231.7], [195.4, 247.4, 179.45, 231.7]];
    var rule = function (y) { return '<i class="la-cv-rule" aria-hidden="true" style="top:calc(var(--c) * ' + y + ')"></i>'; };
    return '<section class="la-cv" aria-label="' + esc(ev.name || "") + '" style="--img:url(' + esc(asset("shop-assets/generated/ticket-cover-collage.jpg")) + ')">' +
      cells.map(function (c) { return '<i class="la-cv-c' + (c[4] ? ' bw' : '') + '" aria-hidden="true" style="--x:' + c[0] + ';--y:' + c[1] + ';--ox:' + c[2] + ';--oy:' + c[3] + '"></i>'; }).join("") +
      '<div class="la-cv-bd">' + esc(T.title[0]) + '</div><div class="la-cv-sh">生日會</div><div class="la-cv-city">' + esc(T.city) + ', TW</div><div class="la-cv-lm">LET’S\nMEET.</div>' +
      '<div class="la-cv-ch">' + esc(T.kicker) + '</div><h1 class="la-cv-h">讓我們再見面吧</h1>' + rule(466) +
      '<div class="la-cv-dr"><div class="la-cv-d">' + mo + '.' + da + '</div><div class="la-cv-y"><span>' + (d ? d.getUTCFullYear() : "") + '</span> · <span>' + esc(wk(ev.startAt)) + '</span></div></div><p class="la-cv-ve">' + esc(ev.venue || "") + '</p>' + rule(568) +
      '<div class="la-cv-tr"><div class="la-cv-tp"><div class="la-cv-t">' + esc(k.doors) + '</div><div class="la-cv-in">入場</div></div><div class="la-cv-tp"><div class="la-cv-t2">' + esc(hm(ev.startAt)) + '</div><div class="la-cv-s">' + (sxEN() ? "Starts" : "開始") + '</div></div></div></section>';
  }
  function laHeroHTML(ev) {
    var T = bt(ev), d = tw(ev.startAt), mmdd = d ? (d.getUTCMonth() + 1) + "." + ("0" + d.getUTCDate()).slice(-2) : "";
    var venue = ev.venue ? esc(ev.venue) + (T.city === "TAIPEI" ? '<i class="la-dot">·</i>台北' : "") : "";
    return '<section class="la-hero">' +
      '<div class="la-ph" aria-hidden="true"><img width="900" height="1350" src="' + esc(SHOP_TEXT.assets.portrait) + '" alt="" decoding="async"></div>' +
      '<i class="la-shade" aria-hidden="true"></i><i class="la-tex" aria-hidden="true"></i><i class="la-grain" aria-hidden="true"></i>' +
      '<i class="la-tl" aria-hidden="true"></i><i class="la-splat" aria-hidden="true"></i><i class="la-film" aria-hidden="true"></i><i class="la-strip" aria-hidden="true"></i><i class="la-scrib" aria-hidden="true"></i>' +
      '<div class="la-tx"><div class="la-k">' + esc(T.kicker) + '</div>' +
        '<h1 class="la-t" aria-label="' + esc(T.title.join(" ")) + '">' + T.title.map(function (w) { return '<span aria-hidden="true">' + esc(w) + '</span>'; }).join("") + '</h1>' +
        '<i class="la-brush" aria-hidden="true"></i>' +
        (mmdd ? '<div class="la-dt"><b>' + esc(mmdd) + '</b><span>' + esc(wk(ev.startAt)) + '<i class="la-dot">·</i><em>' + esc(hm(ev.startAt)) + '</em></span></div>' : '') +
        (venue ? '<div class="la-vn">' + laIc("pin") + '<span>' + venue + '</span></div>' : '') +
      '</div><i class="la-edge" aria-hidden="true"></i></section>';
  }
  function laTicketHTML(ev, st) {
    var ts = ev.tiers || [], t0 = ts[0], T = bt(ev);
    var title = T.ticket || (st.solo && t0 ? t0.name : "入場券");
    var badge = st.soldOut ? '<span class="la-badge mute">已售完</span>'
      : st.notOpen ? '<span class="la-badge">' + esc(saleShort(sxEN())) + '</span>' : '<span class="la-badge">販售中</span>';
    var mid = '<div class="la-qr" role="img" aria-label="示意 QR 圖，不是有效票券">' + LA_QR + '<span class="la-qr-s" aria-hidden="true">SAMPLE</span></div><p class="la-qr-n">示意票券・不可入場</p>';
    var more = st.solo && t0 && !st.pre ? '<div class="la-rule"></div><button type="button" class="la-more" data-act="tier-info" data-tier="' + esc(t0.key) + '">查看票券詳情 ' + laIc("ne") + '</button>' : '';
    return '<section class="la-tks"><i class="la-lscrib" aria-hidden="true"></i><i class="la-frag" aria-hidden="true"></i><i class="la-frag b" aria-hidden="true"></i>' +
      '<div class="la-tk' + (more ? '' : ' nomore') + '" role="group" aria-label="' + esc(title) + '"><h2 class="la-tk-t">' + esc(title) + '</h2><div class="la-tk-st">' + badge + '</div><div class="la-perf" aria-hidden="true"></div>' +
      mid + '<div class="la-rule"></div><p class="la-how">這張票，會帶你來到我們見面的地方。</p><p class="la-how2">購票後出示 QR，由工作人員掃碼</p>' + more + '</div>' +
      '<i class="la-palm" aria-hidden="true"></i><i class="la-or" aria-hidden="true"></i></section>';
  }
  function laFootHTML(ev, st) {
    var ts = ev.tiers || [], T = selTier(ev), any = ts.some(function (t) { return tierBuyable(ev, t); }), ar = laIc("arrow"), cv = laCoverOn(ev), b, q;   // B442T：封面沒有示意票，沒在賣的狀態寫在一定看得到的底部按鈕
    if (T && seatEv(ev)) b = '<button type="button" class="la-cta" data-act="buy-go">選擇座位 <small>' + nt(T.price) + '／張</small>' + ar + '</button>';   // B435T：選位場次先選位，張數由選的位子決定，這裡只寫單價
    else if (T && st.solo) b = '<button type="button" class="la-cta" data-act="buy-go">下一步 <small data-la-total>' + nt(preTotal(ev, T)) + '</small>' + ar + '</button>';
    else if (T) b = '<button type="button" class="la-cta" data-act="buy-go">立即購買 <small>' + nt(T.price) + '</small>' + ar + '</button>';
    else if (st.notOpen && !st.soldOut) { b = (seatEv(ev) ? '<button type="button" class="la-cta la-seatview pv-gold" data-act="seat-view">' + (sxEN() ? "View the seat map" : "先看座位圖") + ' <i>›</i></button>' : '') + cdBoxes('la-cdb'); }   /* B578T：購票頁也用倒數四格 */   /* B575T：只寫開賣時間；B576T：加倒數 */
    else if (!any) b = (seatEv(ev) && st.soldOut ? '<button type="button" class="la-cta la-seatview pv-gold" data-act="seat-view">' + (sxEN() ? "View the seat map" : "看座位圖") + ' <i>›</i></button>' : '') +   /* SV2（CÉON 12/13）：售完後在活動頁看座位圖，跟開賣前「先看座位圖」同一顆 */
      '<button type="button" class="la-cta ghost" data-act="open-wallet">' + (cv && st.soldOut ? (sxEN() ? 'Sold out · My tickets' : '已售完 · 我的票') : '我的票') + ar + '</button>';
    else b = '<button type="button" class="la-cta" disabled>選擇票種</button>';
    return '<div class="la-foot">' + b + '</div>';
  }
  /* B337T：生日會資訊區（每行一個元素，英文由 shop-language.js 逐行精確對照替換） */
  function laInfoHTML(ev) {
    var I = bt(ev).info; if (!I || !I.groups) return "";
    return '<section class="la-info" aria-label="' + esc(I.title) + '"><h3 class="la-info-h">' + esc(I.title) + '</h3><p class="la-info-lead">期待在這一天，和你一起度過。</p>' +
      I.groups.map(function (g) { return '<div class="la-info-g">' + g.map(function (l) { return '<p class="la-info-l">' + esc(l) + '</p>'; }).join("") + '</div>'; }).join("") + '</section>';
  }
  function laKeyOn(ev, st) { var I = bt(ev).info; return !!(I && I.key && st.solo && (ev.tiers || [])[0]); }
  function laKeyHTML(ev, st) {   // B437T：重點一次看完，細節在付款前的購票須知
    if (!laKeyOn(ev, st)) return laInfoHTML(ev);
    var I = bt(ev).info, k = I.key, t0 = ev.tiers[0], E = entryOf(ev), perks = sharedItems(ev).length ? sharedItems(ev) : (t0.perks || []);
    var row = function (a, b) { return '<dt>' + esc(a) + '</dt><dd>' + esc(b) + '</dd>'; };
    return '<details class="la-info la-key"><summary><h3 class="la-info-h">' + esc(I.title) + '</h3><i aria-hidden="true">›</i></summary><p class="la-info-lead">期待在這一天，和你一起度過。</p>' +
      '<div class="la-key-v"><b>' + nt(t0.price) + '</b><span>這張票包含</span><ul>' + perks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>' +
      '<dl class="la-key-r">' + (k.prog ? '<dt>活動內容</dt><dd><ul class="la-key-ul">' + k.prog.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>' + (k.progNote ? '<p class="la-key-pn' + (k.upd ? ' la-upd-pn' : '') + '">' + esc(k.progNote) + '</p>' : '') + '</dd>' : '') + (k.upd ? '<div class="la-upd"><p class="la-upd-h">' + esc(k.upd) + '</p>' : '') + row("當天還有", k.also) + (sxEN() ? row("時間", k.time) : '<dt>時間</dt><dd>' + k.time.split("・").map(function (x) { return '<span style="white-space:nowrap">' + esc(x) + '</span>'; }).join("・") + '</dd>') + row("地點", ev.venue || "") + (k.flow ? '<dt>當天流程</dt><dd><ul class="la-key-ul">' + k.flow.map(function (x) { var p = x.split("|"); return '<li><b>' + esc(p[0]) + '</b> <span>' + esc(p[1]) + '</span></li>'; }).join("") + '</ul></dd>' : '') + (E ? row("座位", k.seat || E.short[0]) : '') + (k.dress ? row("Dress Code", k.dress) : '') + (k.merch ? row("限定周邊", k.merch) : '') + (k.upd ? '</div>' : '')   /* CÉON 12/04：照三張資訊卡（領取與入場／穿搭與限定周邊／HI FIVE 離場互動） */ + row("名額", (function () { var n = Number(ev.capacity) || (ev.tiers || []).reduce(function (a, t) { return a + (Number(t.cap) || 0); }, 0); return n > 0 ? n + " 名" : k.cap; })() /* B563T（CÉON 11/14）：名額照後台給的數字（跟 SHOP 首頁「活動名額」同一個算法），後台沒給才寫 120 名 */) + (st.notOpen ? row("開賣", k.sale) : '') + (k.ask ? row("有問題", k.ask) : '') + '</dl>' +
      (E === ENTRY_SEAT ? '' : '<p class="la-key-n">周邊、退票與完整規則，付款前會請你看過一次。</p>') + '</details>' + (E === ENTRY_SEAT ? laTermsHTML(ev) : '');   /* B593：放在生日會資訊下面、不收合，不用點開就看得到 */
  }
  function laTermsHTML(ev) {   // B593（CÉON 11/29 轉正）：購票須知重點放進生日會資訊，選位前就看得到；文字照 ENTRY_SEAT.terms 和 termsBodyHTML 原文，完整內容開同一個購票須知彈窗
    var it = ENTRY_SEAT.terms.items, d = refundBy(ev), f = refundFrom(ev), li = function (a) { return '<li>' + a + '</li>'; };
    return '<section class="la-terms"><h4 class="la-terms-h">購票須知</h4><p class="la-terms-d">公告日期：2026/11/29</p><div class="la-terms-red"><p class="la-terms-t">買票前一定要知道</p><ul>' +
      li(esc(it[1])) + li(esc(it[2])) + li(esc(it[3])) +
      li('<span>演出日前 10 日' + (d ? '（' + d + '）' : '') + '前可申請退票，手續費為票面金額 10%。</span><span>演出日前 10 日內' + (f ? '（' + f + ' 起）' : '') + '不接受退換票，但可以在「我的票」轉讓給朋友。</span>') +
      '</ul></div><button type="button" class="la-terms-btn" data-act="buy-terms">閱讀完整購票須知 ›</button></section>';
  }
  function buyHTML() {
    var ev = buyEv(), n = S.tickets.filter(isShown).length;
    if (is14(ev)) return c14BuyHTML(ev, n);
    var right = '<button class="r tkb-mine" data-act="open-wallet">我的票' + (n ? ' <b>' + n + '</b>' : '') + '</button>';
    var h = buyBar("SHOP", "TICKETS", right).replace('class="tk-bar tkb-bar"', 'class="tk-bar tkb-bar la-bar"');
    if (!ev) return '<div class="tkb la">' + h + '<div class="tk-empty">' + (S.loading ? "載入中…" : "目前沒有開放購票的活動。") + '</div></div>';
    var ts = ev.tiers || [];
    if (isSolo(ev) && tierBuyable(ev, ts[0])) S.buySel = ts[0].key;   // 只有一種票就直接選好（同原本）
    var st = laState(ev), soloSel = st.solo && !!selTier(ev), x = "";
    if (!st.solo) x += '<div class="tkb-list" role="radiogroup" aria-label="選擇票種">' + ts.map(function (t) { return tierRow(ev, t); }).join("") + '</div>';
    if (!soloSel && !st.pre) x += '<p class="tkb-fine">' + esc(BUY_TEXT.limitNote) + '　·　' + esc(termsFor(ev)) + '　<button class="tkb-lk" data-act="buy-terms">完整購票須知 ›</button></p>';
    /* 商品在下一步選購；這裡只提前取得資料，不呈現商品。 */
    if (!st.pre) mEnsure(ev.id, function () {
      var L = layerEl("checkout"), box = L && L.querySelector("#tkm-pre");
      if (box && S.buy && S.buy.evId === ev.id) box.outerHTML = mPreRows(ev);
    });
    var cv = laCoverOn(ev); return '<div class="tkb la' + (cv ? ' la-noir' : '') + '">' + h + (cv ? laCoverHTML(ev) : laHeroHTML(ev)) + (cv ? '' : laTicketHTML(ev, st)) + (laKeyOn(ev, st) ? '' : entryStep1HTML(ev)) + (x ? '<div class="la-extra">' + x + '</div>' : '') + laKeyHTML(ev, st) + laFootHTML(ev, st) + '</div>';
  }
  /* 紙票撕邊＋兩側缺口（依實際大小畫；字放大、旋轉螢幕會重畫） */
  function laShape(root) {
    var tk = root && root.querySelector(".la-tk"); if (!tk) return;
    var draw = function () {
      if (!tk.isConnected) { if (tk.__ro) tk.__ro.disconnect(); return; }
      var w = tk.offsetWidth, h = tk.offsetHeight; if (!w || !h) return;
      var pf = tk.querySelector(".la-perf"), py = pf ? pf.offsetTop + 1 : -999, r = Math.max(10, 13 * Math.min(window.innerWidth || 390, 480) / 430);
      var seed = 1227, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var J = function () { var v = rnd(); return v > .93 ? 2.6 + rnd() * 1.6 : v * 1.9; };
      var P = [], x, y, k, a, s = 6;
      for (x = 0; x < w; x += s) P.push([x, J()]);
      for (y = 0; y < h; y += s) {
        if (y > py - r - 1 && y < py + r + 1) { if (!P.rn) { P.rn = 1; for (k = 0; k <= 14; k++) { a = -Math.PI / 2 + Math.PI * k / 14; P.push([w - r * Math.cos(a), py + r * Math.sin(a)]); } } continue; }
        P.push([w - J(), y]);
      }
      for (x = w; x > 0; x -= s) P.push([x, h - J()]);
      for (y = h; y > 0; y -= s) {
        if (y > py - r - 1 && y < py + r + 1) { if (!P.ln) { P.ln = 1; for (k = 0; k <= 14; k++) { a = Math.PI / 2 - Math.PI * k / 14; P.push([r * Math.cos(a), py + r * Math.sin(a)]); } } continue; }
        P.push([J(), y]);
      }
      var poly = "polygon(" + P.map(function (p) { return p[0].toFixed(1) + "px " + p[1].toFixed(1) + "px"; }).join(",") + ")";
      tk.style.webkitClipPath = poly; tk.style.clipPath = poly;
    };
    draw();
    if (window.ResizeObserver && !tk.__ro) { tk.__ro = new ResizeObserver(draw); tk.__ro.observe(tk); }
  }
  function buyHTML0() {
    var ev = buyEv(), n = S.tickets.filter(isShown).length;
    var right = '<button class="r tkb-mine" data-act="open-wallet">我的票' + (n ? ' <b>' + n + '</b>' : '') + '</button>';
    var h = buyBar("SHOP", "TICKETS", right);
    if (!ev) return h + '<div class="tk-empty">' + (S.loading ? "載入中…" : "目前沒有開放購票的活動。") + '</div>';
    var tiers = ev.tiers || [];
    if (isSolo(ev) && tierBuyable(ev, tiers[0])) S.buySel = tiers[0].key;   // B225T：只有一種票就直接選好
    var _pre = preSale(ev);
    h += heroHTML(ev) + (_pre ? "" : summaryHTML(ev));
    h += '<div class="tkb-list" role="radiogroup" aria-label="選擇票種">' + tiers.map(function (t) { return tierRow(ev, t); }).join("") + '</div>';
    var T0 = selTier(ev), solo = isSolo(ev) && !!T0;
    if (!solo && !_pre) h += '<p class="tkb-fine">' + esc(BUY_TEXT.limitNote) + '　·　' + esc(termsFor(ev)) + '　<button class="tkb-lk" data-act="buy-terms">完整購票須知 ›</button></p>';
    if (!_pre) h += solo ? mPreRows(ev) : mBuySection(ev);
    var T = selTier(ev), anyBuy = tiers.some(function (t) { return tierBuyable(ev, t); }), notOpen = !tiers.some(function (t) { return t.onSale; }) || ev.onSale === false;
    var foot;
    if (T && solo) foot = '<img src="' + esc(asset(BUY_TEXT.assets.thumb)) + '" alt=""><div class="fx"><span>合計</span><b>' + nt(preTotal(ev, T)) + '</b></div><button class="tkb-cta" data-act="buy-go">下一步 <i>→</i></button>';
    else if (T) foot = '<img src="' + esc(asset(BUY_TEXT.assets.thumb)) + '" alt=""><div class="fx"><span>已選擇 ' + esc(T.name) + '</span><b>' + nt(T.price) + '</b></div><button class="tkb-cta" data-act="buy-go">立即購買 <i>→</i></button>';
    else if (notOpen) foot = '<div class="fx"><span>' + esc(ev.name || "") + '</span><b class="dim">' + esc(saleShort(sxEN())) + '</b></div><button class="tkb-cta' + (preIn() ? ' ghost' : '') + '" data-act="buy-remind">' + esc(saleShort(sxEN())) + '</button>';
    else if (!anyBuy) foot = '<div class="fx"><span>' + esc(ev.name || "") + '</span><b class="dim">目前無可購買票種</b></div><button class="tkb-cta ghost" data-act="open-wallet">我的票</button>';
    else foot = '<div class="fx"><span>還沒選擇票種</span><b class="dim">點上方票種開始</b></div><button class="tkb-cta" disabled>選擇票種</button>';
    h += '<div class="tkb-foot">' + foot + '</div>';
    return '<div class="tkb">' + h + '</div>';
  }
  function tierDetailSheet(key) {
    var ev = buyEv(); if (!ev) return;
    if (preSale(ev)) return;   /* B282T：還沒開賣不公布票種詳情與票價 */
    var t = (ev.tiers || []).filter(function (x) { return x.key === key; })[0]; if (!t) return;
    S.detailTier = key;
    var ok = tierBuyable(ev, t);
    var btn = ok ? '<button class="tk-btn p tkb-pick" data-sact="tier-pick">選擇 ' + esc(t.key === "ga" ? ((ev.tiers || []).length === 1 ? t.name : "一般") : t.key.toUpperCase()) + '</button>'
      : '<button class="tk-btn g" data-sact="close">' + (tierLeft(t) === 0 ? "已售完" : saleTx(sxEN())) + '</button>';
    sheet('<div class="tkb-sh"><button class="x" data-sact="close" aria-label="關閉">' + ic("close", "bi") + '</button>' +
      '<div class="hd"><div class="ib">' + ic(tierIcon(t)) + '</div><div><b>' + esc(t.name) + '</b><span>剩 ' + esc(tierLeft(t)) + ' 席 · 編號 ' + num3(t.numFrom) + '–' + num3(t.numTo) + '</span></div><em>' + nt(t.price) + '</em></div>' +
      '<div class="pt">票種福利</div><ul>' + (t.perks || []).map(function (p) { return '<li><i>' + ic(perkIcon(p), "bi") + '</i>' + esc(p) + '</li>'; }).join("") + '</ul>' +
      sharedList(ev) +
      ((t.perks || []).some(function (p) { return /合照/.test(p); }) ? '<div class="nt">' + (t.key === "ga" ? (ev.photoPrice > 0 ? '生日牆合照需另外加購 PhotoPass NT$390（買票後在「我的票」加購）；由官方攝影師拍攝，自己的合格成片全數下載。' : '生日牆全體合照與全場大合照由官方攝影師拍攝，精選照片免費下載。') : (t.key === "vvip" ? '60 秒一對一已含合照（沒有另一段合照時段）；' : '') + '合照由官方攝影師拍攝，<b>自己的合格合照成片全數免費下載</b>，無須加購（經篩選、基本校色的高解析 JPEG，不含 RAW、失焦、閉眼與測試照）。') + '</div>' : '') +
      '<div class="nt">' + esc(BUY_TEXT.note) + '　<button class="tkb-lk" data-sact="buy-terms">完整購票須知 ›</button></div>' + btn + '</div>');
    var bx = sheetEl && sheetEl.querySelector(".tk-box"); if (bx) bx.classList.add("tkb-shbox");
  }

  /* ---------- 購買確認頁 ---------- */
  /* 選位（CÉON 11/05）：場次設了 seatMap 才啟用。張數＝選了幾個位子，結帳頁的張數鈕換成座位列 */
  function seatEv(ev) { return !!(ev && ev.seatMap) && !C.demo; }
  function seatsOf(b) { return b && Array.isArray(b.seats) ? b.seats : []; }
  /* B441T：保留分鐘只看「這一場」這次跟後台拿到的（/ticket/seats?event=），只放記憶體、用場次分開，不留在手機；還沒拿到或後台沒給就不講數字。
     訂單倒數看建立訂單當下記在 lastOrder 的分鐘，不看現在的設定 */
  function seatHold(ev) { var c = ev && S.seatCfg && S.seatCfg[ev.id]; return c ? Number(c.hold) || 0 : 0; }
  function seatCfgSet(evId, j) { S.seatCfg = S.seatCfg || {}; S.seatCfg[evId] = { hold: j && Number(j.holdMin) > 0 ? Number(j.holdMin) : 0 }; return j; }
  function seatCfgLoad(ev) { return fetch(C.api + "/ticket/seats?event=" + encodeURIComponent(ev.id) + "&token=" + encodeURIComponent(PICK_TOK), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { seatCfgSet(ev.id, j); coHoldSync(); }).catch(function () {}); }
  function coHoldSync() {
    var b = S.buy, L = layerEl("checkout"), ev = b && (buyEvent(b.evId) || buyEv()), en = sxEN(); if (!L || !ev) return;
    var h = L.querySelector(".tk-seathint span"), t = L.querySelector("#tk-tbody .tk-hold"), f = L.querySelector(".tkc-full");
    if (h) h.textContent = seatHintTx(ev, en); if (t) t.textContent = HOLD_TXT(ev); if (f) f.innerHTML = '<h4>完整購票須知</h4>' + termsBodyHTML(ev);
  }
  function seatHintTx(ev, en) { var n = seatHold(ev);
    if (S.pickPay || S.payGone) return en ? "Held for you. This is not a completed purchase. Finish paying before the countdown ends; pressing Pay again does not add time. If time runs out, choose your seats again. Seats can’t be changed after payment." : "座位保留中，還沒完成購買。請在下方倒數結束前完成付款，再按一次付款不會多給時間；超過時間要重新選位。付款後不能更換座位。";   /* B473T：沒付款回來是接著原本的付款時間倒數，不能再寫「按下後 5 分鐘內完成付款」 */
    return en ? "Held for you. This is not a completed purchase. Tap Pay before the countdown ends" + (n ? ", then finish paying within " + n + " minutes" : "") + ". If time runs out, choose your seats again. Seats can’t be changed after payment." : "座位保留中，還沒完成購買。請在下方倒數結束前按「前往付款」" + (n ? "，按下後 " + n + " 分鐘內完成付款" : "") + "；超過時間要重新選位。付款後不能更換座位。"; }   // B469T（CÉON 11/09）：「付款後不能更換座位」從底部移到座位這裡；底部只留倒數和付款按鈕，「請先閱讀並同意」上面勾選處已經有
  function seatRowHTML(b, T) {
    var ss = seatsOf(b), en = sxEN(), ev = buyEvent(b.evId) || buyEv(), nm = b.seatNames || ss, q = ss.length, tick = T ? Number(T.price) * Math.max(1, q) : 0, tot = T && q ? coTotal(ev, T, b) : 0;
    var amt = T ? '<div class="tk-seatamt"><span><span>' + esc(T.name) + '</span>' + (q ? ' × ' + q : '') + '</span><b>' + nt(tick) + (q ? '' : '／張') + '</b>' + (tot > tick ? '<small><span>加購</span> ' + nt(tot - tick) + '</small><small class="tt"><span>合計</span> ' + nt(tot) + '</small>' : '') + '</div>' : '';
    var cls = q > 1 ? 'many' : q ? (String(nm[0]).length > 2 ? 'l3' : '') : 'none', sep = en ? ", " : "、";
    return '<div id="tk-tq"' + (q > 1 ? ' class="tq-many"' : '') + '><div class="tkm-qty tk-seatrow"><span>' + (en ? "Seats" : "你的座位") + '</span><b class="' + cls + '">' + (q ? nm.map(function (x, i) { return '<span>' + esc(x) + (i < nm.length - 1 ? sep : '') + '</span>'; }).join("") : (en ? "Not chosen yet" : "尚未選位")) + '</b><button type="button" class="tk-seatgo" data-act="co-seat">' + (q ? (en ? "Change" : "更換座位") : (en ? "Choose" : "選位")) + '</button></div>' + amt + (q ? '<small class="tk-seathint"><b>' + (en ? "We hope you’ll see this day from this seat." : "期待你從這個位置，看見今天。") + '</b><span>' + esc(seatHintTx(ev, en)) + '</span></small>' : '') + '</div>';
  }
  var seatLoadQ = null;   // B500T：生日會頁先載好座位圖程式；同時叫好幾次只載一份
  function seatLoad(cb, quiet) {
    if (window.SkySeat) return cb();
    if (seatLoadQ) return void seatLoadQ.push(cb);
    seatLoadQ = [cb];
    var sc = document.createElement("script"); sc.src = (C.base || "") + "seat-picker.js?v=S14";   /* SV1（CÉON 12/13 轉正）：售完只能看、全部灰色 */   // B592（CÉON 11/24 轉正）：選位畫面最下面置中，多一行「剩 N 張」
    sc.onload = function () { var q = seatLoadQ || []; seatLoadQ = null; q.forEach(function (f) { try { f(); } catch (e) {} }); };
    sc.onerror = function () { var q = seatLoadQ || []; seatLoadQ = null; if (sc.parentNode) sc.parentNode.removeChild(sc); if (q.length === 1 && quiet) return; S.seatOpening = false; coReveal(); msg("#tk-bmsg", "座位圖載入失敗，請再試一次"); }; document.head.appendChild(sc);
  }
  /* 點選即鎖（CÉON 11/05 定）：座位圖裡點到就送後台鎖 2 分鐘。token 只在這個分頁有效；結帳頁每 45 秒續鎖，離開結帳頁就放掉 */
  var PICK_TOK = (function () { var t = ""; try { t = sessionStorage.getItem("tk:pick") || ""; } catch (e) {} if (!/^[A-Za-z0-9_-]{8,40}$/.test(t)) { t = "p" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); try { sessionStorage.setItem("tk:pick", t); } catch (e) {} } return t; })();
  function seatPick(evId, ids) {   // B435T：一次送一筆、照順序送。手機網路慢時連點座位，較舊的那筆晚到會蓋掉新的
    var go = function () { return fetch(C.api + "/ticket/seats/pick", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ event: evId, token: PICK_TOK, seats: ids, session: S.session || undefined, fresh: !S.pickLeft }) }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.error === "need_login") seatRelogin(); if (j && j.leftMs != null) { S.pickLeft = { ms: Number(j.leftMs), at: Date.now() }; if (!j.pay) S.payGone = false; if (!!j.pay !== !!S.pickPay) { S.pickPay = !!j.pay; try { coHoldSync(); } catch (e) {} } } if (j && j.error === "pick_expired") seatExpired(); return j; }); };
    var p = (S.pickQ || Promise.resolve()).then(go, go);
    S.pickQ = Promise.race([p, new Promise(function (r) { setTimeout(r, 8000); })]).catch(function () {});   // 一筆卡住也不擋後面
    return p;
  }
  /* B453T（CÉON 11/07）：一次購買從第一次點座位起 10 分鐘內要按前往付款。時間以後台為準，這裡只顯示倒數 */
  function seatLeft() { var p = S.pickLeft; return p ? p.ms - (Date.now() - p.at) : null; }
  function seatExpired() {
    var b = S.buy, ui = S.seatUI, tx = sxEN() ? "Your 10 minutes ran out and the seats were released. Choose again. You have not been charged." : "選位時間到了，座位已放掉，請重新選位。還沒建立付款，不會扣款。";
    if (S.seatExpiredAt && Date.now() - S.seatExpiredAt < 2000) return; S.seatExpiredAt = Date.now();
    S.pickLeft = null; S.pickPay = false; S.payGone = false; clearInterval(S.seatKeepT); clearInterval(S.seatClockT); coNoteLost();
    if (b) { b.seats = []; b.seatNames = []; b.seatOwn = []; b.tq = 0; seatPick(b.evId, []).catch(function () {}); }
    if (ui) return ui.expired(tx);
    toast(tx); if (b && $(".tk-seatrow")) { coTQ(0); msg("#tk-bmsg", tx); seatOpen(); }
  }
  function seatClock() {
    var ms = seatLeft(), b = S.buy, el = $(".tk-seatleft"), en = sxEN();
    if (ms == null || !b || !seatsOf(b).length || S.seatUI) { if (el) el.textContent = (ms == null && b && seatsOf(b).length && !S.seatUI && S.payGone) ? (en ? "Time left to pay …" : "選位時間剩 …") : ""; return; }   /* B527T（core-web-vitals：CLS 預留空間）：英文版付款回來等新時間時，這一行不收起來 */
    if (ms <= 0) { seatExpired(); return; }
    var s2 = Math.ceil(ms / 1000); if (el) { el.textContent = (en ? "Time left to pay " : "選位時間剩 ") + Math.floor(s2 / 60) + ":" + ("0" + s2 % 60).slice(-2); el.classList.toggle("warn", ms <= 60e3); }
  }
  function seatKeep(evId) {
    clearInterval(S.seatClockT); S.seatClockT = setInterval(seatClock, 1000); seatClock();
    clearInterval(S.seatKeepT);
    S.seatKeepT = setInterval(function () {
      if (S.seatUI) return;   // B435T：座位圖開著時由座位圖自己續鎖，這裡送舊位子會把剛點的新位子洗掉
      var b = S.buy, ss = b ? seatsOf(b) : [];
      if (!ss.length || !$(".tk-seatrow")) { clearInterval(S.seatKeepT); if (!$(".tk-seatrow") && !S.paying) seatPick(evId, []).catch(function () {}); return; }   // 離開結帳頁 → 放掉；付款中不放（後台已正式保留）
      seatSync(evId);
    }, 45e3);
  }
  var CO_NOTE_LOST = "這筆還沒付款，不會扣款，填的資料都還在，但座位有變動，請重新選位再付款。如果剛剛其實已經付款，幾秒內會自動跳到購買成功，請不要再付一次。";
  function coNoteLost() { if (!S.coNote || S.coNote === CO_NOTE_LOST) return; S.coNote = CO_NOTE_LOST; var bn = $('.tk-layer[data-layer=checkout] .cx9-backnote'); if (bn) bn.textContent = sxTr(S.coNote); }   // B518T（T5）：座位被選走／放掉了，上方那句不能再寫「座位和資料都還在」
  function seatSync(evId) {   // 續鎖；手機進背景太久被別人買走時，把座位拿掉並說清楚
    var b = S.buy, ss = b ? seatsOf(b) : []; if (!ss.length) return;
    seatPick(evId, ss).then(function (j) {
      if (!j || !j.ok || S.buy !== b || !(j.taken || []).length) return;
      var names = b.seatNames || ss, keep = [], kn = [];
      ss.forEach(function (k, i) { if (j.taken.indexOf(k) < 0) { keep.push(k); kn.push(names[i]); } });
      b.seats = keep; b.seatNames = kn; b.seatOwn = keep; b.tq = keep.length;
      var tn = j.takenNames || [], lost = tn.join("、") + (tn.length > 1 ? " 這些位置" : " 這個位置") + "剛被選走了，再挑一個喜歡的位置吧。還沒建立付款，不會扣款。";
      coNoteLost(); coTQ(0); msg("#tk-bmsg", lost); toast(lost);   // B435T：提示在頁底看不到，頁頂也要跳
    }).catch(function () {});
  }
  /* B452T（CÉON 11/07）：沒登入不能選位。先用 Email 驗證碼登入，成功才進結帳和座位圖；後台 m48 同樣會擋 */
  function seatGate(ev, go) {
    if (!(seatEv(ev) || is14(ev)) || S.session) return go();
    ensureSession().then(function (ok) { if (ok) go(); else seatLogin(go); });
  }
  function seatLogin(go) {
    sheet('<h3>' + (is14(buyEv()) ? '登入後才能購票' : '登入後才能選位') + '</h3>' + (is14(buyEv()) ? loginPartHTML("登入", o14L("用 Email 登入，不用先註冊。門票會寄到這個信箱。", "Sign in with your email. No sign-up needed. Your tickets go to this address.")) : loginPartHTML("登入並選位")) + '<button class="tk-btn g" data-sact="close">取消</button>');
    if (is14(buyEv())) { o14Css(); o14Light(); }
    bindLogin2(function () { closeSheet(); loadMine(true).then(function () { if (o14On()) o14Sync(true); }); go(); if (o14On()) evReload(); });
    if (o14On() && $("#tk-em2")) $("#tk-em2").__n14Checkout = true;
  }
  function seatRelogin() {   // 登入過期：關掉座位圖，重新登入後回到選位
    if (!S.session) return; S.session = null; lsSet(K.sess, null);
    var ui = S.seatUI; S.seatUI = null; if (ui) ui.close();
    seatLogin(seatOpen);
  }
  function seatBuy(ev, tier) {   // 從購票頁以外的入口進來（例如票夾的「再買一張給朋友」）：和「下一步」同一條路
    var ts = ev.tiers || [], T = tier || (ts.length === 1 ? ts[0].key : null);
    closeSheet(); if (is14(ev)) return o14Open(T); S.buyEv = ev.id; S.pre = {}; S.buySel = T;
    if (!T) return openLayer("buy");   // 多票種：先到購票頁選票種
    return seatGate(ev, function () {
      createOrder(ev.id, T); if (isSolo(ev)) { S.buy.mb = false; S.buy.mh = false; S.buy.mq = 1; }
      var l = openLayer("checkout", { hold: true }); seatOpen(); return l;   // B500T：直接進座位圖
    });
  }
  /* B577T（CÉON 11/15「要，只能看」）：開賣前先看座位圖。不用登入、不能選、不佔位；點位子只提示開賣時間 */
  /* SV1（CÉON 12/13）：全場售完後座位圖也能打開，只能看、全部灰色，不標自己的位子。有人退票、剩餘不是 0 就不算售完，照原本購票流程走 */
  function seatSoldOut(ev) { var ts = (ev && ev.tiers) || []; return ts.length ? ts.every(function (t) { return t.left === 0; }) : !!ev && ev.left === 0; }
  function seatView(ev) {
    if (!ev || !seatEv(ev) || S.seatUI) return;
    var T = (ev.tiers || [])[0] || {}, en = sxEN(), sold = seatSoldOut(ev);
    seatLoad(function () {
      if (S.seatUI) return;
      S.seatUI = SkySeat.open({ en: en, max: 1, price: Number(T.price) || 0, soldView: sold,
        view: sold ? (en ? "Sold out. The seat map is view only." : "全場已售完，座位圖只能看")
          : en ? "On sale Nov 22, 1 pm (Taipei). View only for now." : "11月22日下午1點準時開賣，現在只能看",
        viewTip: sold ? (en ? "Sold out. Seats can't be chosen." : "已售完，座位不能選") : en ? "Seats open at 1 pm on Nov 22 (Taipei)." : "11月22日下午1點開賣後才能選位",
        load: function () { return fetch(C.api + "/ticket/seats?event=" + encodeURIComponent(ev.id), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { return seatCfgSet(ev.id, j); }); },
        onClose: function () { S.seatUI = null; } });
    });
  }
  function seatOpen(fromBack) {
    if (S.seatUI || S.seatOpening) return;
    S.seatBackOut = fromBack === true;   // B482T：記下這次座位圖是不是從結帳頁「返回」打開的   /* B473T：座位圖已經開著、或正在載入，就不再開第二層（疊兩層時，上面那層按確認後，下面那層會留在畫面上，用它自己的選位繼續續鎖，看起來像點了卻沒選到） */
    var b = S.buy; if (!b) return coReveal(); var ev = buyEvent(b.evId) || buyEv(), T = ev && (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0]; if (!T) return coReveal();
    if (seatEv(ev) && !S.session) { coReveal(); return seatGate(ev, seatOpen); }
    S.seatOpening = true; setTimeout(function () { S.seatOpening = false; }, 12000);   /* 載入失敗也不會永遠鎖住 */
    seatLoad(function () {
      S.seatOpening = false;
      if (S.buy !== b || S.layers.indexOf("checkout") < 0) return;   // 座位圖程式載入時人已經離開結帳頁
      if (S.seatUI) return coReveal();
      setTimeout(coReveal, 250);   // B500T：座位圖蓋上去之後，結帳頁才在下面就位
      S.seatUI = SkySeat.open({ en: sxEN(), max: b.pp ? 1 : tQMax(T), price: Number(T.price), selected: seatsOf(b), own: b.seatOwn || [],
        load: function () { return fetch(C.api + "/ticket/seats?event=" + encodeURIComponent(ev.id) + "&token=" + encodeURIComponent(PICK_TOK), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { return seatCfgSet(ev.id, j); }); },
        pick: function (ids) { return seatPick(ev.id, ids); },
        left: seatLeft, onTimeUp: function () { seatExpired(); },
        onDone: function (ss, nm) { S.seatUI = null; S.seatBackOut = false; if (S.buy !== b) return; b.seats = ss; b.seatNames = nm; b.tq = ss.length; msg("#tk-bmsg", ""); coTQ(0); seatKeep(ev.id); seatSync(ev.id); },   // B435T：確認當下再核對一次，點完馬上按確認時，後台的回覆不會漏掉
        /* B435T（CÉON 11/06）：座位圖按返回。沒選過位子就回到上一頁，不留下「尚未選位卻顯示一張票」的結帳頁；更換時返回，原本的位子要鎖回來 */
        onClose: function () { S.seatUI = null;
          if (S.seatBackOut) { S.seatBackOut = false; if (S.layers[S.layers.length - 1] === "checkout") back(true); return; }   // B482T：從結帳頁按返回來的座位圖，再按返回＝回到生日會那頁（離開結帳頁時位子會放掉）
          if (S.buy === b && seatsOf(b).length) { seatSync(ev.id); seatKeep(ev.id); return; } seatPick(ev.id, []).catch(function () {}); if (S.layers[S.layers.length - 1] === "checkout") back(); } });
    });
  }
  function coLeave() {   // B435T：離開結帳頁：座位圖一起關、位子馬上放掉（不等下一次續鎖），填好的資料留給下次進來
    var b = S.buy, ui = S.seatUI, g = function (id) { var x = $("#" + id); return x ? x.value : ""; }; S.coNote = "";
    S.coDraft = { email: g("tk-bem"), nick: g("tk-bnick"), phone: g("tk-bph") };
    clearInterval(S.seatKeepT); clearInterval(S.seatClockT); S.seatUI = null; if (ui) ui.close();
    if (b && b.kind === "meet" && (ui || seatsOf(b).length) && !S.paying) seatPick(b.evId, []).catch(function () {});
  }
  function seatTag(t) { return t && t.seatId ? t.seatName || t.seatId : ""; }
  function createOrder(evId, tier) { var d = S.coDraft || {}; S.buy = { evId: evId, kind: "meet", tier: tier, otpSent: false, nick: d.nick || "", phone: d.phone || "" }; return S.buy; }   // hook：之後改成向伺服器建單也只換這裡
  function coBlur() { try { var a = document.activeElement; if (a && a.blur && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) a.blur(); } catch (e) {} }   /* B563T：在姓名欄按鍵盤「完成」送出付款時，游標還留在欄位裡；從綠界回來結帳頁就不重畫，付款鈕一直轉。送出前先把游標收掉 */
  function startPayment() {                                                                                              // hook：付款一律走伺服器 /ecpay/create
    if (o14On()) {
      if (S.buy.n14Checking || S.buy.n14Releasing || S.buy.n14ReleaseNote || o14Busy() || S.layers[S.layers.length - 1] !== "checkout" || document.querySelector("#r14, #ecpg-sheet")) return;
      if (n14Pending(S.buy.evId)) return n14CheckSent(S.buy.evId);
      if (n14BuyBlock()) { o14Sync(true); return; }
      var oT = o14Tier(), oE = buyEvent(S.buy.evId), order = S.buy;
      if (!oT || !oE || !tierBuyable(oE, oT) || o14Cap(oE, oT) < Number(order.tq || 1) ||
          order.n14Offer !== n14Quote(oT, order)) { o14Sync(true); return; }
      if (!S.session) return seatGate(oE, function () {
        if (S.buy === order) n14ResumeCheckout();
      });
      if (!layerEl("checkout") || !layerEl("checkout").querySelector(".o14 [data-act=co-pay]") ||
          !$("#tk-bnick") || !$("#tk-bph") || !n14Details()) {
        if (!$("#tk-bnick") || !$("#tk-bph")) renderLayer("checkout");
        else n14GoToDetails(true);
        return;
      }
      if (!order.tSeen || !order.tOk) { coBlur(); return coAgreeAsk(); }
    }
    if (S.buy && S.buy.kind === "meet" && !S.session && (seatEv(buyEvent(S.buy.evId) || buyEv()) || is14(buyEvent(S.buy.evId) || buyEv()))) return seatGate(buyEvent(S.buy.evId) || buyEv(), startPayment);
    if (S.buy && S.buy.kind === "meet" && seatEv(buyEvent(S.buy.evId) || buyEv()) && !seatsOf(S.buy).length) return seatOpen();

    if (coNeedAgree(S.buy)) return coAgreeAsk();   // B437T：沒點開、沒勾就不能付款
    S.coNote = "";
    if (loggedIn()) { var b = $('[data-act="co-pay"]'); if (b && b.classList.contains("pm-busy")) return;   /* B473T：已經在送出了，鍵盤再按一次「完成」不會建第二筆付款 */ if (!nickOk()) return; coBlur(); if (b) pmBusy(b); payNow(); }   // B385T：按鈕縮成圓形轉圈
    else buyPayEmail(false);
  }
  /* paymentWebhook / issueTicket：伺服器端（Worker 收綠界通知 → 發票寄信），前端不寫死付款結果，只用 awaitPurchase 輪詢票夾 */
  try { window.CHANCE_TICKETS = { checkBeforeExit:n14CheckBeforeExit, preLogin: function () { preLogin(buyEv()); }, createOrder: createOrder, startPayment: startPayment, awaitIssue: function (e) { awaitPurchase(e, "meet"); } }; } catch (e) {}

  /* B217T：一般票可在確認頁勾選「加購生日牆合照」，一次付款（productKey：meet-<場次>-ga-pp，價格由伺服器讀後台） */
  function coPPAvail(ev, T) { return false; }   // B433T（CÉON 11/06）：結帳不賣生日牆合照
  /* B406T（CÉON 11/03）：不限每人張數，一筆可買 1–5 張；多張票都寄到同一個 Email，可以在 App 裡轉讓給朋友。加購生日牆合照時維持 1 張 */
  var TQ_MAX = 5;
  function tQMax(T) { if (T && o14On()) return Math.max(1, Math.min(o14Cap(buyEvent(S.buy.evId) || buyEv(), T), Number(T.max) || TQ_MAX)); var l = T && T.left != null ? Number(T.left) : TQ_MAX, m = T && Number(T.max) || TQ_MAX; return Math.max(1, Math.min(TQ_MAX, m, l || 1)); }
  /* B437T（CÉON 11/06）：所有細節放進付款前的購票須知。一定要點開過才能勾，勾了才能付款；不想讀是買家自己的決定 */
  var HOLD_TXT = function (ev) { var n = seatHold(ev); return seatEv(ev) ? '從第一次點座位起 10 分鐘內要按「前往付款」（看下方倒數）；' + (n ? '按下後請在 ' + n + ' 分鐘內完成付款，' : '按下後') + '請留在付款頁、不要關閉。超過時間要重新選位。' : '按「前往付款」後請在 10 分鐘內完成付款；超過時間，名額會先讓給下一位。'; };   // B363T：搶票時只保留 3 分鐘
  function coTermsHTML(ev, T, b) {
    var mi = mInfo(ev.id), r = mi ? mResolve(mi, tkSel(b)) : null;
    return '<div class="tkc-terms"><button type="button" class="tkc-thead" data-act="co-terms" aria-expanded="' + !!b.tOpen + '" aria-controls="tk-tbody"><span><b>購票須知</b><small data-t-tip>' + (b.tSeen ? '看完後到下方勾選同意' : '付款前必須點開看過') + '</small></span><i aria-hidden="true">›</i></button>' +
      '<div class="tkc-tbody" id="tk-tbody"' + (b.tOpen ? '' : ' hidden') + '>' +   // B465T（CÉON 11/08）：拿掉重複的摘要（保留時間、入場與座位、購買前請注意、生日會資訊原文），只留一份完整須知
      '<div class="tkb-terms tkc-full"><h4>完整購票須知</h4>' + termsBodyHTML(ev) + '</div></div></div>' +
      '<button type="button" class="tkc-agree' + (b.tOk ? ' on' : '') + '" role="checkbox" aria-checked="' + !!b.tOk + '" aria-disabled="' + !b.tSeen + '" data-act="co-agree"><i aria-hidden="true"></i><span>我已看過並同意購票須知</span></button>' +
      '<div class="tk-msg" id="tk-bmsg"></div>';   // B465T：退票那句在完整須知裡已經有，勾選下面不再重複
  }
  function coWaitCls(b) { return b && !b.tOk && !coNoSeat(b) ? " wait" : ""; }
  /* B448T：CÉON 定稿 C 雙區票根為預設；?ctaStyle=a/b 仍可比較，只看這次網址、不存；無參數或亂填＝C */
  var CTA_STYLE = (function () { var m = /[?&]ctaStyle=([abc])(?:[&#]|$)/.exec(BOOT_QS); return m ? m[1] : "c"; })();
  document.documentElement.setAttribute("data-cta-style", CTA_STYLE);
  /* 頁面字型只載 400／700，600 會變 700。另外取 600 的小字集改名，只給這三顆按鈕用，不影響其他字；取不到就退回原字型 */
  fetch("https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@600&display=swap&text=" + encodeURIComponent("立即購票買選擇座位前往付款確認席下一步種尚未開賣提前排隊已售完我的第起／張先登入，直接 ·✓$,&/下午點準時（）二ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"))
    .then(function (r) { return r.ok ? r.text() : ""; })
    .then(function (css) { if (!css) return; var st = document.createElement("style"); st.textContent = css.replace(/font-family:\s*'Noto Sans TC'/g, "font-family:'CTA Noto TC'"); document.head.appendChild(st); })
    .catch(function () {});
  function coTipHTML() { return '<p class="cta-tip">' + (sxEN() ? "Please read and agree to the ticket terms first" : "請先閱讀並同意購票須知") + '</p>'; }
  function coNeedAgree(b) { var L = layerEl("checkout"); return !!(b && L && L.querySelector('[data-act="co-agree"]') && !b.tOk && !coNoSeat(b)); }
  function coTermsSync() {
    if (o14On()) { o14Sync(true); return; }
    var b = S.buy, L = layerEl("checkout"); if (!b || !L) return;
    var bd = L.querySelector("#tk-tbody"), hd = L.querySelector('[data-act="co-terms"]'), tip = L.querySelector("[data-t-tip]"), ag = L.querySelector('[data-act="co-agree"]'), cp = L.querySelector('[data-act="co-pay"]');
    if (bd) bd.hidden = !b.tOpen; if (hd) hd.setAttribute("aria-expanded", String(!!b.tOpen)); if (tip) tip.textContent = b.tSeen ? "看完後到下方勾選同意" : "付款前必須點開看過";
    if (ag) { ag.classList.toggle("on", !!b.tOk); ag.setAttribute("aria-checked", String(!!b.tOk)); ag.setAttribute("aria-disabled", String(!b.tSeen)); }
    if (cp) cp.classList.toggle("wait", !!coWaitCls(b));
  }
  function coRules() { var b = S.buy, L = layerEl("checkout"), el = L && L.querySelector(".tkc-terms"); if (!b) return; b.tOpen = b.tSeen = true; coTermsSync(); if (el) try { el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {} }   // 頁首「活動與入場規則」：打開同一份須知
  function coTermsMsgOff() {
    var m = $("#tk-bmsg");
    if (m && /^(?:請勾選同意購票須知，才能付款。|請先看過購票須知，再勾選同意才能付款。|Please tick to agree to the ticket rules\.)$/.test(m.textContent.trim())) {
      m.textContent = ""; m.className = "tk-msg";
    }
  }
  function coTermsTap() { var b = S.buy; if (!b) return; b.tOpen = !b.tOpen; if (b.tOpen) b.tSeen = true; hap(8); coTermsSync(); coTermsMsgOff(); }
  function coAgreeAsk() {   // 還沒點開：替他打開、帶到須知開頭。點開過沒勾：帶到勾選的地方
    var b = S.buy; if (!b) return; var L = layerEl("checkout"), first = !b.tSeen, el;
    if (o14On()) { msg("#tk-bmsg", first ? "" : o14L("請勾選同意購票須知，才能付款。", "Please tick to agree to the ticket rules.")); if (first) return o14Terms(true); el = L && L.querySelector(".o14 .ag"); if (el) try { el.querySelector(".ck").focus({ preventScroll: true }); el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} return; }
    if (first) b.tOpen = b.tSeen = true; coTermsSync();
    el = L && L.querySelector(first ? ".tkc-terms" : '[data-act="co-agree"]');
    msg("#tk-bmsg", first ? "請先看過購票須知，再勾選同意才能付款。" : "請勾選同意購票須知，才能付款。");
    if (el) try { el.scrollIntoView({ block: first ? "start" : "center", behavior: "smooth" }); } catch (e) {}
  }
  function coAgreeTap() { var b = S.buy; if (!b || o14On() && o14Busy()) return; if (!b.tSeen) return coAgreeAsk(); b.tOk = !b.tOk; if (o14On()) { b.n14OptOut = !b.tOk; if (b.tOk) { b.cut = 0; b.n14PriceChanged = false; } } b.again = false; hap(8); coTermsSync(); coTermsMsgOff(); }
  function coWhoHTML(fields, em) {   // 資料都填過就收成一行，要改再打開；欄位留在頁面上，檢查和送單都不變
    var b = S.buy || {}, nk = String(b.nick || lsGet("tk:nick") || "").trim(), ph = String(b.phone || lsGet("tk:phone") || meGet().phone || "").trim();
    if (b.whoOpen || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em || "") || !nk || ph.replace(/\D/g, "").length < 8) return fields;
    return '<div class="tkc-who"><div><small>收票資料</small><b>' + esc(nk) + '</b><span>' + esc(maskEmail(em)) + '</span><span>手機末 4 碼 ' + esc(ph.slice(-4)) + '</span></div><button type="button" class="tk-seatgo" data-act="co-who">修改</button></div><div id="tk-cowho" hidden>' + fields + '</div>';
  }
  function coWhoOpen() { var b = S.buy, w = $("#tk-cowho"), c = $(".tkc-who"); if (b) b.whoOpen = true; if (w) w.hidden = false; if (c) c.remove(); if (o14On() && w) { var wb = $('.o14 [data-o="w"]'); if (wb) wb.remove(); } }
  function coNoSeat(b) { return !!b && b.kind === "meet" && seatEv(buyEvent(b.evId) || buyEv()) && !seatsOf(b).length; }   // B435T：選位場次還沒有位子＝還沒有票，不算 1 張
  function coTotalTxt(ev, T, b) { return coNoSeat(b) ? "選位後計算" : nt(coTotal(ev, T, b)); }
  function coPayHTML(ev, T, b) { return coNoSeat(b) ? "<span>選擇座位</span> <i>→</i>" : "<span>前往付款</span> <small>" + nt(coTotal(ev, T, b)) + "</small> <i>→</i>"; }
  function coSumRow(T, b) { var q = tQ(b, T); return '<span>' + esc(T.name) + (q > 1 ? " ×" + q : "") + '</span><b>' + (coNoSeat(b) ? nt(T.price) + "／張" : nt(Number(T.price) * q)) + '</b>'; }
  function tQ(b, T) { if (!b || b.pp) return 1; if (coNoSeat(b)) return 0; return Math.max(1, Math.min(Math.floor(Number(b.tq || 1)), tQMax(T))); }
  function coTotal(ev, T, b) { return Number(T.price) * tQ(b, T) + (b && b.pp && !mCodeFor(ev, b) && coPPAvail(ev, T) ? Number(ev.photoPrice) : 0) + mAddPrice(ev, b); }
  function tQtyHTML(T, b) {
    if (b && seatEv(buyEvent(b.evId) || buyEv())) return seatRowHTML(b, T);
    var q = tQ(b, T), mx = b && b.pp ? 1 : tQMax(T);
    return '<div class="tkm-qty" id="tk-tq"><span>張數</span><button type="button" data-act="co-tq" data-d="-1" aria-label="減少"' + (q <= 1 ? " disabled" : "") + '>−</button><b>' + q + '</b><button type="button" data-act="co-tq" data-d="1" aria-label="增加"' + (q >= mx ? " disabled" : "") + '>＋</button><small>' + (T && Number(T.max) ? esc(T.name) + '每個帳號限 ' + esc(T.max) : '每個帳號最多 ' + TQ_MAX) + ' 張</small></div>';
  }
  function coTQ(d) {
    var b = S.buy; if (!b) return;
    var ev = buyEvent(b.evId) || buyEv(), T = ev && (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0]; if (!T) return;
    if (o14On() && (o14Busy() || !o14Cap(ev, T))) return;
    b.tq = Math.max(1, Math.min(tQ(b, T) + d, b.pp ? 1 : tQMax(T))); b.cut = 0; hap(6); if (o14On()) { o14Sync(); return; }
    var L = layerEl("checkout"); if (!L) return;
    var box = L.querySelector("#tk-tq"); if (box) box.outerHTML = tQtyHTML(T, b);
    var sr = L.querySelector("[data-tq-row]"); if (sr) sr.innerHTML = coSumRow(T, b);
    var one = L.querySelector("[data-co-one]"); if (one) one.hidden = coNoSeat(b);
    coTermsSync(); coHoldSync();
    var tb = L.querySelector(".tkb-total b"); if (tb) tb.textContent = coTotalTxt(ev, T, b);
    var cp = L.querySelector('[data-act="co-pay"]'); if (cp && !cp.disabled) cp.innerHTML = coPayHTML(ev, T, b);
    if (L.querySelector("#tkm-pre")) preMToggle("");   // 票變少時，周邊數量跟著降
  }
  function ppAddonHTML(ev, T, b) {
    if (!coPPAvail(ev, T)) return "";
    var on = !!(b && b.pp);
    return '<div class="tkb-sec">加購</div><button type="button" class="tkb-addon' + (on ? " on" : "") + '" data-act="co-pp" aria-pressed="' + on + '"><i class="bx">' + (on ? "✓" : "") + '</i><span class="tx"><b>生日牆合照</b><small>在生日牆與 CHANCE 合照一次，成片全數下載</small></span><em>＋' + nt(ev.photoPrice) + '</em></button>';
  }
  function coPPToggle() {
    var b = S.buy; if (!b) return;
    var ev = buyEvent(b.evId) || buyEv(), T = ev && (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0];
    if (!coPPAvail(ev, T)) return;
    b.pp = !b.pp; hap(8);
    var L = layerEl("checkout"); if (!L) return;
    var btn = L.querySelector(".tkb-addon"); if (btn) { btn.classList.toggle("on", b.pp); btn.setAttribute("aria-pressed", String(b.pp)); btn.querySelector(".bx").textContent = b.pp ? "✓" : ""; }
    var tb = L.querySelector(".tkb-total b"); if (tb) tb.textContent = coTotalTxt(ev, T, b);
    var cp = L.querySelector('[data-act="co-pay"]'); if (cp && !cp.disabled) cp.innerHTML = coPayHTML(ev, T, b);
  }
  function coFields(red) {
    var logged = loggedIn(), em = logged ? myEmail() : ((S.coDraft && S.coDraft.email) || lsGet(K.email) || ""), T = selTierOf(), f = function (h) { return red ? '<div class="tkc-f">' + h + '</div>' : h; };
    return coWhoHTML(f(logged ? '<div class="tkb-mail">' + ic("check", "bi s") + '<span>票會寄到 <b>' + esc(maskEmail(myEmail())) + '</b>，也會存進「我的票」</span></div><div class="tkb-hint">這是你登入的帳號，不能改。要換 Email，請先登出，再用另一個 Email 登入。</div>' :   // B499T：登入帳號的 Email 不能改，講清楚
      '<label class="tkb-sec" for="tk-bem">收票 Email</label><input class="tk-in tkb-in" id="tk-bem" type="email" aria-required="true" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="' + (red ? '輸入電子信箱' : '你的 email') + '" value="' + esc(em) + '"><div class="tkb-hint">票會寄到這裡，記得填一個收得到信的信箱。</div>' + TMAIL) +
      f('<label class="tkb-sec" for="tk-bnick">' + (red ? '真實姓名' : '你的真實姓名') + '</label>' + nickInput("tkb-in") + '<div class="tkb-hint">' + esc(nickHint(T)) + '</div>') + f(phoneBlock()), em) + f(invBlock());   // B496T：發票欄不收進「收票資料」，每次都看得到
  }
  function selTierOf() { var b = S.buy || {}, ev = buyEvent(b.evId) || buyEv(); return ev && (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0]; }
  function checkoutHTML() {
    if (o14On() && buyEvent(S.buy.evId)) return o14HTML();
    var b = S.buy || {}, ev = buyEvent(b.evId) || buyEv(), T = ev && (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0];
    var red = !!(ev && laCoverOn(ev) && isSolo(ev)), h = buyBar(S.layers.indexOf("buy") >= 0 ? "票券" : "SHOP", "購買票券", red ? '<button class="r tkc-rules" data-act="co-rules">活動與入場規則  ↗</button>' : "");   // B359T：返回鍵一律寫上一頁的名字
    if (!ev || !T) return '<div class="tkb">' + h + '<div class="tk-empty">請先選擇票種。</div></div>';
    mDropOut(ev);   /* B563T */
    if (S.coNote) h += '<p class="cx9-backnote" role="status">' + esc(S.coNote) + '</p>';   // B468T（CÉON 11/09）：沒付款回來的說明放最上面，和周邊、卡包一樣
    if (isSolo(ev)) return checkoutSolo(ev, T, b, h, red);   // B225T：精簡確認頁
    var X = bt(ev), d = tw(ev.startAt), mmdd = d ? (d.getUTCMonth() + 1) + "." + ("0" + d.getUTCDate()).slice(-2) : "";
    h += '<div class="tkb-ev"><div class="po"><img src="' + esc(asset(BUY_TEXT.assets.thumb)) + '" alt=""><div class="pt"><span>' + esc(X.kicker) + '</span><b>' + esc(X.short) + '</b><i>' + esc(mmdd) + '</i></div></div>' +
      '<div class="in"><h3>' + esc(ev.name || "CHANCE") + '</h3><p>' + ic("cal", "bi s") + esc(md(ev.startAt)) + '（' + esc(wk(ev.startAt)) + '）' + esc(hm(ev.startAt)) + '</p><p>' + ic("pin", "bi s") + esc(ev.venue || "") + '</p><p>' + ic("people", "bi s") + esc(ev.capacity || "") + ' 席</p></div></div>';
    h += '<div class="tkb-sec">已選擇票種</div><div class="tkb-row sel static"><div class="ib">' + ic(tierIcon(T)) + '</div><div class="mid"><div class="nm">' + esc(T.name) + '</div><div class="meta">剩 ' + esc(tierLeft(T)) + ' 席 · 編號 ' + num3(T.numFrom) + '–' + num3(T.numTo) + '</div></div><div class="rt"><div class="pr">' + nt(T.price) + '</div></div>' + chipsHTML(T, 3) + '</div>';
    h += '<div class="tkb-qty"><div class="tkb-sec">數量</div><div class="row"><b class="one">1 張</b><span>' + esc(BUY_TEXT.limitNote) + '</span></div></div>';
    h += ppAddonHTML(ev, T, b) + mAddonHTML(ev, T, b);
    h += coFields();
    h += '<div class="tkb-total"><span>應付金額</span><b>' + coTotalTxt(ev, T, b) + '</b></div><p class="tkb-almost" data-co-one' + (coNoSeat(b) ? ' hidden' : '') + '>再一步，我們就約好了。</p>' + coTermsHTML(ev, T, b);
    h += payEnNote();
    h += '<div class="tkb-foot solo">' + (seatEv(ev) ? '<div class="tk-payline"><small class="tk-seatleft">' + (S.payGone ? (sxEN() ? "Time left to pay …" : "選位時間剩 …") : "") + '</small></div>' : '') + '<button class="tkb-cta wide' + coWaitCls(b) + '" data-act="co-pay">' + coPayHTML(ev, T, b) + '</button></div>';
    return '<div class="tkb">' + h + '</div>';
  }

    /* ===== B225T：生日限定周邊（手鍊／帽T／雙件組）＋海外寄送 =====
     價格、庫存、截止、運費都以伺服器 /ticket/merch 為準；前端只負責顯示與送出。 */
  var MLBL = { b: "手鍊", h: "帽T", s: "雙件組", bh: "手鍊＋帽T" };   /* 舊備援；B342T 起名稱一律讀後台設定（mLbl） */
  function mNm(it, k) { return it ? (it.short || it.name || k) : k; }
  function mLbl(evId, code) {   /* B342T：周邊名稱讀後台（A3 海報組／組合…），不再寫死手鍊帽T */
    var mi = mInfo(evId), I = (mi && mi.m.items) || {};
    if (code === "bh") return (I.b && I.h) ? mNm(I.b, "b") + "＋" + mNm(I.h, "h") : MLBL.bh;
    return I[code] ? mNm(I[code], code) : (MLBL[code] || code);
  }
  S.mm = {}; S.mmTried = {}; S.morders = []; S.mx = null;
  function mInfo(evId) { return (evId && S.mm[evId]) || null; }
  function mEnsure(evId, cb) {
    if (!evId || S.mm[evId] || S.mmTried[evId]) return;
    S.mmTried[evId] = 1;
    api("/ticket/merch?eventId=" + encodeURIComponent(evId)).then(function (j) {
      if (j && j.ok && j.merch) { S.mm[evId] = { m: j.merch, ship: j.ship, v: j.v || "", ppt: !!j.posterPerTicket }; if (cb) cb(); else S.layers.forEach(renderLayer); if (S.mineMerchWait) { S.mineMerchWait = 0; render(); } }   // B360T：SHOP「我的票」區的周邊訂單
    }).catch(function () {});
  }
  function mLoadMine() {
    if (!S.session) return Promise.resolve();
    var owner = S.session, account = n14Reads.account, seq = ++n14Reads.serial;
    return n14Read("/ticket/merch/mine", { session: owner }).then(function (j) {
      if (!n14Account(owner, account) || seq < n14Reads.merch) return;
      n14Reads.merch = seq;
      n14Reads.merchFailed = !j || !j.ok || !n14List(j.orders);
      if (!n14Reads.merchFailed) S.morders = j.orders;
    }).catch(function () {
      if (!n14Account(owner, account) || seq < n14Reads.merch) return;
      n14Reads.merch = seq; n14Reads.merchFailed = true;
    });
  }
  function mSel(o) { return o && o.mb && o.mh ? "bh" : o && o.mb ? "b" : o && o.mh ? "h" : ""; }
  /* B531T（CÉON 11/13，合作方確認）：1,880 元門票已含 6 號小卡 → 購票結帳頁只留加購「A3 海報組」（現場領、每張票 1 組）；「A3 海報組＋6 號小卡組合」限海外，只在 SHOP 單買、寄送地區不是台灣才能買 */
  var TK_ADDON_B_ONLY = true;
  function tkSel(b) { return TK_ADDON_B_ONLY ? (b && b.mb ? "b" : "") : mSel(b); }
  function mResolve(mi, code) {   // 跟伺服器同一套：兩件都選且雙件組有貨 → 雙件組
    if (!mi || !code) return null;
    var I = mi.m.items;
    if (code === "bh" && I.s && I.s.left > 0) code = "s";
    if (code === "bh") return I.b && I.h ? { code: "bh", price: I.b.price + I.h.price, label: mNm(I.b, "b") + "＋" + mNm(I.h, "h") } : null;
    var it = I[code]; return it ? { code: code, price: it.price, label: it.short || it.name } : null;
  }
  /* B551T（CÉON 11/13，粉絲測試）：以前買過一次某樣周邊，那一項就整個變灰「你已購買」，但後台沒有每人限購（perPerson 0）。
     → 只有後台真的設了「每人限購」才擋。A3 海報組改成「一張票一組」，見 mPosterRoom */
  function mOwned(evId, k) { var mi = mInfo(evId); if (!mi || !(Number(mi.m.perPerson) > 0)) return false; return S.morders.some(function (o) { return o.eventId === evId && o.items && o.items[k]; }); }
  /* B551T：SHOP 單買 A3 海報組＝要有門票，可買組數＝持有的票（有效＋已入場）－已買過的海報組（含跟票加購、不含已退）。
     沒登入看不到票 → 回 null，讓後台判斷（m72 會擋並說明）。跟票一起加購不用這個（一張票一組，在結帳頁算） */
  function mPosterRoom(evId) {
    var mi = mInfo(evId); if (!mi || !mi.ppt || !loggedIn()) return null;
    var tk = S.tickets.filter(function (t) { return t.eventId === evId && (t.status === "valid" || t.status === "used"); }).length;
    var got = 0; S.morders.forEach(function (o) { if (o.eventId === evId && o.status !== "refunded" && o.items && o.items.b) got += Number(o.items.b) || 0; });
    return { tickets: tk, bought: got, left: Math.max(0, tk - got) };
  }
  function mPosterTx(rm, en) {
    if (!rm) return en ? "Ticket holders only · 1 set per ticket" : "有門票才能買・每張票 1 組";
    if (rm.tickets < 1) return en ? "Ticket holders only · 1 set per ticket" : "有門票才能買・每張票 1 組";
    if (rm.left < 1) return en ? (rm.tickets > 1 ? "All " + rm.tickets + " of your tickets already have a set" : "Your ticket already has a set") : (rm.tickets > 1 ? "你的 " + rm.tickets + " 張票都已買過（每張票 1 組）" : "你的票已經買過 1 組（每張票 1 組）");
    return en ? "You can buy " + rm.left + " more (1 set per ticket)" : "你還可以買 " + rm.left + " 組（每張票 1 組）";
  }
  function mCut(mi) { var d = mi && mi.m.cutoff ? tw(mi.m.cutoff) : null; return d ? (d.getUTCMonth() + 1) + "/" + d.getUTCDate() : ""; }
  function mCodeFor(ev, b) { var mi = ev && mInfo(ev.id); return mi && mi.m.open && b ? tkSel(b) : ""; }
  /* B563T：加購的周邊賣完了 → 把勾選拿掉。以前那一列變灰按不到（取消不了），可是金額和送去後台的商品還算著它，後台每次都回「賣完了」，票也買不成 */
  function mDropOut(ev) {
    var mi = ev && mInfo(ev.id), I = mi && mi.m.items; if (!I) return;
    ["b", "h"].forEach(function (k) { if (!I[k] || !(I[k].left <= 0)) return; if (S.pre) S.pre["m" + k] = false; if (S.buy && S.buy.kind === "meet" && S.buy.evId === ev.id) S.buy["m" + k] = false; });
  }
  /* B343T：後台 M2（/ticket/merch 回 v:"m2"）才開「數量（每筆最多 5 組）」與「沒有票也能現場領（姓名＋電話）」；舊後台照舊 1 組、現場領要有票 */
  var MQ_MAX = 5;
  function mV2(evId) { var mi = mInfo(evId); return !!(mi && mi.v === "m2"); }
  function mTicketCap(o) { var b = S.buy; return b && b.kind === "meet" && (o === b || o === S.pre) ? Math.max(1, Number(b.tq) || 1) : MQ_MAX; }   // B433T（CÉON 11/06）：買票加購周邊，一張票配一組
  function mQMax(evId, o) { var mi = mInfo(evId); if (!mi) return 1; var I = mi.m.items, c = mSel(o), n = Math.min(MQ_MAX, mTicketCap(o));
    if (o && o === S.mx && c === "b") { var rm0 = mPosterRoom(evId); if (rm0) n = Math.min(n, Math.max(1, rm0.left)); }   /* B551T */
    ["b", "h"].forEach(function (k) { if ((c === k || c === "bh") && I[k]) n = Math.min(n, Number(I[k].left || 0)); }); return Math.max(1, n); }
  function mQ(evId, o) { if (!mV2(evId) || !o) return 1; var q = Math.floor(Number(o.mq || 1)); return Math.max(1, Math.min(q, mQMax(evId, o))); }
  function mQtyHTML(evId, o, act, attr) {
    if (!mV2(evId) || !mSel(o)) return "";
    var q = mQ(evId, o), mx = mQMax(evId, o);
    return '<div class="tkm-qty"><span>數量</span><button type="button" ' + attr + '="' + act + '" data-d="-1" aria-label="減少"' + (q <= 1 ? " disabled" : "") + '>−</button><b>' + q + '</b><button type="button" ' + attr + '="' + act + '" data-d="1" aria-label="增加"' + (q >= mx ? " disabled" : "") + '>＋</button><small>' + (mTicketCap(o) < 99 && S.buy && (o === S.buy || o === S.pre) ? '每張票可加購 1 組' : '每筆最多 ' + MQ_MAX + ' 組') + '</small></div>';
  }
  function mAddPrice(ev, b) { var mi = ev && mInfo(ev.id); if (!mi || !mi.m.open) return 0; var r = mResolve(mi, tkSel(b)); return r ? r.price * mQ(ev.id, b) : 0; }
  function mRows(evId, o, act) {   // act："co-m"（結帳頁 data-act）或 "m-t"（單買彈窗 data-sact）
    var mi = mInfo(evId); if (!mi) return "";
    var I = mi.m.items, attr = act === "co-m" ? "data-act" : "data-sact";
    var row = function (k) {
      var it = I[k]; if (!it) return "";
      var own = mOwned(evId, k), out = it.left <= 0, on = !!o["m" + k] && !own && !out;
      return '<button type="button" class="tkb-addon tkm-row' + (on ? " on" : "") + (own || out ? " off" : "") + '" ' + attr + '="' + act + '" data-k="' + k + '" aria-pressed="' + on + '"' + (own || out ? " disabled" : "") + '>' +
        '<i class="bx">' + (on ? "✓" : "") + '</i>' + (it.img ? '<img class="tkm-im" src="' + esc(asset(it.img)) + '" alt="">' : '') +
        '<span class="tx"><b>' + esc(it.name) + '</b><small>' + esc(it.perk) + (own ? "・你已購買" : out ? "・已售完" : mStockTx(it, sxEN()) ? "・" + esc(mStockTx(it, sxEN())) : "") + '</small></span><em>＋' + nt(it.price) + '</em></button>';
    };
    var h = row("b") + (act === "co-m" && TK_ADDON_B_ONLY ? "" : row("h")), r = mResolve(mi, act === "co-m" ? tkSel(o) : mSel(o));
    if ((act === "co-m" ? tkSel(o) : mSel(o)) === "bh" && r) h += r.code === "s"
      ? '<div class="tkm-set">✨ 兩件一起買，自動變成 <b>雙件組 ' + nt(I.s.price) + '</b>（省 ' + nt(mi.m.setSave) + '，多一對一 60 秒）・剩 ' + esc(I.s.left) + ' 組</div>'
      : '<div class="tkm-set dim">雙件組已售完，兩件以單品價計算</div>';
    else if (I.s && I.s.left > 0 && !mOwned(evId, "s")) h += '<div class="tkm-hint">同時勾選手鍊＋帽T，自動套用雙件組 ' + nt(I.s.price) + '（省 ' + nt(mi.m.setSave) + '・含一對一 60 秒）</div>';
    return h;
  }
  /* ---- 結帳頁加購 ---- */
  function mAddonHTML(ev, T, b) {
    var mi = ev && mInfo(ev.id); if (!mi) { mEnsure(ev && ev.id); return ""; }
    if (!mi.m.open) return "";
    return '<div id="tkm-co"><div class="tkb-sec">加購生日限定周邊 <small class="tkm-cut">' + (mCut(mi) ? '預購至 ' + esc(mCut(mi)) + '・' : '') + '活動當天現場領取</small></div><p class="tkm-lead">把這天的回憶，也一起帶回家。</p>' + mRows(ev.id, b || {}, "co-m") + '</div>';
  }
  function coMToggle(k) {
    var b = S.buy; if (!b) return;
    var ev = buyEvent(b.evId) || buyEv(), mi = ev && mInfo(ev.id); if (!mi || mOwned(ev.id, k)) return;
    b["m" + k] = !b["m" + k]; hap(8);
    var T = (ev.tiers || []).filter(function (t) { return t.key === b.tier; })[0], L = layerEl("checkout"); if (!L || !T) return;
    var box = L.querySelector("#tkm-co"); if (box) box.outerHTML = mAddonHTML(ev, T, b);
    var tb = L.querySelector(".tkb-total b"); if (tb) tb.textContent = coTotalTxt(ev, T, b);
    var cp = L.querySelector('[data-act="co-pay"]'); if (cp && !cp.disabled) cp.innerHTML = coPayHTML(ev, T, b);
  }
  function mDoneHTML(evId) {   // 以伺服器的周邊訂單為準（跳綠界回來後記憶體會清空）
    var ev = buyEvent(evId) || {}, mi = mInfo(evId);
    var o = S.morders.filter(function (x) { return x.eventId === evId && x.mode !== "ship" && Date.now() - Date.parse(x.paidAt || 0) < 3 * 3600e3; }).slice(-1)[0];
    if (!o) return "";
    var nm = o.code === "s" && mi ? mi.m.items.s.name : mLbl(evId, o.code);
    return '<div class="tkb-okinfo tkm-ok">🎁<span>已加購 <b>' + esc(nm) + '</b>，' + esc(md(ev.startAt)) + ' 生日會當天，到8F A 廳旁長桌出示票券 QR 領取' + (o.code === "s" ? "（含一對一 60 秒）" : "") + '。</span></div>';   /* B563T（CÉON 11/14）：領周邊只要出示票券 QR */
  }
  /* ---- B225T 精簡購票：單一票種時，第 1 頁就能勾周邊，第 2 頁只確認 ---- */
  S.pre = {};
  function isSolo(ev) { return !!ev && (ev.tiers || []).length === 1; }
  function preTotal(ev, T) { return Number(T.price) + mAddPrice(ev, S.pre); }
  function mSetMode(ev, o) { var mi = mInfo(ev.id), I = mi && mi.m.items; return !!(o.mb && o.mh && I && I.s && I.s.left > 0 && !mOwned(ev.id, "s")); }
  (function () { if (document.getElementById("la-css")) return; var l = document.createElement("link"); l.id = "la-css"; l.rel = "stylesheet"; l.href = asset("ticket-la-t281.css") + "?v=B459T-1"; document.head.appendChild(l); var st = document.createElement("style"); st.textContent = ".la-tk.nomore{padding-bottom:calc(20 * var(--u))}"; document.head.appendChild(st); })();   /* B281T：票券頁 LA 版樣式（只有本檔載入） */
  function mPreRows(ev) {
    var mi = mInfo(ev.id); if (!mi) { mEnsure(ev.id); return '<div id="tkm-pre"></div>'; }
    if (!mi.m.open) return '<div id="tkm-pre">' + mBuySection(ev) + '</div>';
    var I = mi.m.items, o = S.pre; if (TK_ADDON_B_ONLY) o.mh = false; var sm = mSetMode(ev, o);
    var row = function (k) {
      var it = I[k]; if (!it) return "";
      var own = mOwned(ev.id, k) || (k === "s" && (mOwned(ev.id, "b") || mOwned(ev.id, "h"))), out = it.left <= 0;
      var on = !own && !out && (k === "s" ? sm : (!!o["m" + k] && !sm));
      var sub = own ? "你已購買" : out ? "已售完" : (k !== "s" && sm) ? "已包含在雙件組" : k !== "s" ? mStockTx(it, sxEN()) : "";   // B437T：現場領取只在標題講一次；B481T：其他時候寫「限量 N 組・剩 M 組」
      var pic = it.img || "";
      if ((ev.id === "meet-20261227" || ev.id === "meet-test") && k === "b" && (!pic || /(?:^|\/)a3-poster-set\.jpg(?:\?.*)?$/.test(pic))) pic = "shop-assets/merch-1227/poster-concept-b.jpg?v=2";
      if ((ev.id === "meet-20261227" || ev.id === "meet-test") && k === "h" && (!pic || /(?:^|\/)a3-set-no6-card\.jpg(?:\?.*)?$/.test(pic))) pic = "shop-assets/merch-1227/poster-card-concept-b.jpg?v=2";
      // B376T：跟周邊購買頁同一個版型（一件一張卡：圓點、圖、品名、價格另起一行、說明），顏色配票紙
      return '<button type="button" class="mxp-it' + (on ? " on" : "") + '" data-act="pre-m" data-k="' + k + '" aria-pressed="' + on + '"' + (own || out ? " disabled" : "") + '><i aria-hidden="true"></i>' +
        (pic ? '<img src="' + esc(asset(pic)) + '" alt="">' : '') +
        '<span class="mxp-t"><b>' + esc(k === "s" ? (it.short || it.name) : it.name) + '</b><span>＋' + nt(it.price) + (k === "s" && !out ? '<em>★ 最划算' + (mStockTx(it, sxEN()) ? '・' + esc(mStockTx(it, sxEN())) : '') + '</em>' : '') + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>';
    };
    var q = mQ(ev.id, o), qx = mQMax(ev.id, o);
    var qty = mV2(ev.id) && mSel(o) ? '<div class="mxp-qty"><span>數量</span><div class="mxp-step"><button type="button" data-act="pre-mq" data-d="-1" aria-label="減少一組"' + (q <= 1 ? " disabled" : "") + '>−</button><output aria-live="polite" aria-label="數量">' + q + '</output><button type="button" data-act="pre-mq" data-d="1" aria-label="增加一組"' + (q >= qx ? " disabled" : "") + '>＋</button></div><small>' + (mTicketCap(o) < 99 && S.buy && (o === S.buy || o === S.pre) ? '每張票可加購 1 組' : '每筆最多 ' + MQ_MAX + ' 組') + '</small></div>' : '';
    return '<div id="tkm-pre"><div class="tkb-sec">加購生日限定周邊 <small class="tkm-cut">選填・活動當天現場領取</small></div><p class="tkm-lead">把這天的回憶，也一起帶回家。</p>' + (TK_ADDON_B_ONLY ? row("b") : row("s") + row("b") + row("h")) + qty +
      '<p class="tkb-fine">' + (S.buy && S.buy.kind === "meet" ? '<span>每張票可加購 1 組。</span> ' : '') + '<span>商品圖片為示意圖，實際商品以實物為準。</span></p><p class="tkb-fine tkm-ship">' + (TK_ADDON_B_ONLY ? '人在海外想買 A3 海報組＋6 號小卡組合，或已經有票想加買？' : '人在海外，或已經有票想加買？') + '<button class="tkb-lk" data-act="m-open" data-ev="' + esc(ev.id) + '">單買周邊 ›</button></p></div>';   /* B563T（CÉON 11/14）：這個入口不只給海外，按鈕只寫「單買周邊」 */
  }
  function preMToggle(k) {
    var ev = buyEv(), mi = ev && mInfo(ev.id); if (!mi || (k && mOwned(ev.id, k))) return;
    if (TK_ADDON_B_ONLY && k && k !== "b") return;
    var o = S.pre, sm = mSetMode(ev, o);
    if (!k) {}   /* B343T：只重畫（數量） */
    else if (k === "s") { o.mb = o.mh = !sm; }
    else if (sm) { if (k === "b") o.mh = false; else o.mb = false; }
    else o["m" + k] = !o["m" + k];
    if (k) hap(8);
    var L = layerEl("checkout") || layerEl("buy"); if (!L) return;
    var box = L.querySelector("#tkm-pre"); if (box) box.outerHTML = mPreRows(ev);
    if (k) dotPop(L.querySelector('#tkm-pre .mxp-it.on[data-k="' + k + '"] > i'));   // B385T
    if (S.buy && S.buy.evId === ev.id) {
      S.buy.mb = !!o.mb; S.buy.mh = !!o.mh; S.buy.mq = o.mq || 1;
      var tier = (ev.tiers || []).filter(function (t) { return t.key === S.buy.tier; })[0];
      if (tier) {
        var tb = L.querySelector('.tkb-total b'), cp = L.querySelector('[data-act="co-pay"]');
        if (tb) tb.textContent = coTotalTxt(ev, tier, S.buy);
        if (cp && !cp.disabled) cp.innerHTML = coPayHTML(ev, tier, S.buy);
        var sm = L.querySelector('.tkc-sum'), mi = mInfo(ev.id), sel = mi && mResolve(mi, tkSel(S.buy));
        if (sm) sm.innerHTML = '<span data-tq-row style="display:contents">' + coSumRow(tier, S.buy) + '</span>' + (sel ? '<span>' + esc(sel.code === 's' ? mi.m.items.s.name : sel.label) + (mQ(ev.id, S.buy) > 1 ? ' ×' + mQ(ev.id, S.buy) : '') + '</span><b>' + nt(sel.price * mQ(ev.id, S.buy)) + '</b>' : '');
        var tq = L.querySelector('#tk-tq'); if (tq && seatEv(ev)) tq.outerHTML = tQtyHTML(tier, S.buy);   // B441T：座位區的票＋加購合計跟著變
        var nl = L.querySelector('[data-tkm-note]'); if (nl) nl.hidden = !sel;   /* B344T：購買前請注意的周邊那行跟著勾選 */
      }
    }
    var T = selTier(ev), fb = L.querySelector(".tkb-foot .fx b"); if (fb && T) fb.textContent = nt(preTotal(ev, T));
    var lt = L.querySelector("[data-la-total]"); if (lt && T) lt.textContent = nt(preTotal(ev, T));   /* B281T */
  }
  function coHeadHTML(ev) {
    // B438T：頁首沒有照片，CHANCE 與生日會並排；場次名稱多出來的字（例如測試場）另外一行
    var m = /^CHANCE\s*生日會(.*)$/.exec(String(ev.name || "")), k = bt(ev).info.key, d = tw(ev.startAt), en = sxEN();
    var line = !en && d ? (d.getUTCMonth() + 1) + '.' + ("0" + d.getUTCDate()).slice(-2) + '（' + esc(wk(ev.startAt).replace("星期", "")) + '）｜' + esc(ev.venue || "") : esc(md(ev.startAt)) + '（' + esc(wk(ev.startAt)) + '）' + esc(hm(ev.startAt)) + '・' + esc(ev.venue || "");
    return '<div class="tkc-ev tkc-hd"><h2 class="tkc-tt">' + (m ? '<span class="a">CHANCE</span><span class="b">生日會</span>' : '<span class="b">' + esc(ev.name || "CHANCE") + '</span>') + '</h2>' + (m && m[1] ? '<small class="tkc-tag">' + esc(m[1]) + '</small>' : '') +
      '<p class="d">' + line + '</p>' + (en ? '' : '<p class="t">' + esc(k.doors) + ' 入場　' + esc(hm(ev.startAt)) + ' 開始</p>') + '</div>';
  }
  function checkoutSolo(ev, T, b, h, red) {
    var mi = mInfo(ev.id), r = mi ? mResolve(mi, tkSel(b)) : null;
    if (red) h += coHeadHTML(ev); else h += '<div class="tkc-ev"><b>' + esc(ev.name || "CHANCE") + '</b><span>' + esc(md(ev.startAt)) + '（' + esc(wk(ev.startAt)) + '）' + esc(hm(ev.startAt)) + '・' + esc(ev.venue || "") + '</span></div>';
    h += '<div class="ticket-paper">';
    h += tQtyHTML(T, b);   // B406T；選位場次是座位大卡
    h += ppAddonHTML(ev, T, b);
    h += mPreRows(ev);
    h += '<div class="tkc-fields">' + coFields(red) + '</div>';
    h += '<div class="tkc-after"><div class="tkb-sec">訂單明細</div><div class="tkm-sum tkc-sum"><span data-tq-row style="display:contents">' + coSumRow(T, b) + '</span>' +
      (r ? '<span>' + esc(r.code === "s" ? mi.m.items.s.name : r.label) + (mQ(ev.id, b) > 1 ? " ×" + mQ(ev.id, b) : "") + '</span><b>' + nt(r.price * mQ(ev.id, b)) + '</b>' : '') + '</div>';
    h += '<div class="tkb-total"><span>應付金額</span><b>' + coTotalTxt(ev, T, b) + '</b></div><p class="tkb-almost" data-co-one' + (coNoSeat(b) ? ' hidden' : '') + '>再一步，我們就約好了。</p>' + coTermsHTML(ev, T, b) + '</div>';
    h += '</div>';
    h += payEnNote();
    h += '<div class="tkb-foot solo">' + (seatEv(ev) ? '<div class="tk-payline"><small class="tk-seatleft">' + (S.payGone ? (sxEN() ? "Time left to pay …" : "選位時間剩 …") : "") + '</small></div>' : '') + '<button class="tkb-cta wide' + coWaitCls(b) + '" data-act="co-pay">' + coPayHTML(ev, T, b) + '</button></div>';
    return '<div class="tkb' + (red ? ' co-noir' : '') + '">' + h + '</div>';
  }
  /* ---- 選票頁：周邊展示 ---- */
  function mBuySection(ev) {
    var mi = mInfo(ev.id); if (!mi) { mEnsure(ev.id); return ""; }
    var I = mi.m.items, ks = ["b", "h", "s"].filter(function (k) { return I[k]; }); if (!ks.length) return "";
    var h = '<div class="tkb-sec tkm-sec">生日限定周邊 <small class="tkm-cut">' + (mi.m.open ? (mCut(mi) ? "預購至 " + esc(mCut(mi)) : "預購中") : mi.m.onSale ? "預購已截止" : "即將開賣") + '</small></div><div class="tkm-grid">';
    ks.forEach(function (k) { var it = I[k];
      h += '<div class="tkm-card">' + (it.img ? '<img src="' + esc(asset(it.img)) + '" alt="" loading="lazy">' : '') + '<div class="c"><b>' + esc(it.name) + '</b><span>' + esc(it.perk) + '</span><em>' + nt(it.price) + '</em><i>' + (it.left > 0 ? esc(mStockTx(it, sxEN()) || "售完為止") : "已售完") + '</i></div></div>'; });
    h += '</div><div class="tkm-note">商品圖為示意圖，實際商品以實物為準。買票時可在結帳頁加購 A3 海報組；A3 海報組＋6 號小卡是給不能來生日會的海外粉絲，只寄送台灣以外的地址。</div>';
    if (mi.m.open) h += '<button class="tkb-cta ghost wide tkm-open" data-act="m-open" data-ev="' + esc(ev.id) + '">單買周邊 <i>→</i></button>';   /* B563T */
    return h;
  }
  /* ---- 票夾卡片 ---- */
  function mFoot(ev, mine) {
    var od = S.morders.filter(function (o) { return o.eventId === ev.id; }), mi = mInfo(ev.id);
    if (!mi && mine.length) mEnsure(ev.id);
    /* B418T（CÉON 11/04 截圖：同一個商品排了三行）：這裡把同商品、同領取方式合併成一行寫數量；每一筆原始訂單都還在「周邊訂單」，按這行就到 */
    var grp = {}, order = [];
    od.forEach(function (o) {
      var st = o.mode === "ship" ? (o.shipped ? "已寄出・追蹤 " + o.shipped.tracking : "活動後寄出") : "現場領取" + (o.code === "s" ? "・含一對一 60 秒" : "");
      var key = o.code + "|" + st, g = grp[key]; if (!g) { g = grp[key] = { code: o.code, st: st, qty: 0, n: 0 }; order.push(g); }
      g.qty += Number(o.qty) || 1; g.n++;
    });
    var h = order.map(function (g) {
      return '<div class="foot pp"><div class="l">🎁 ' + esc(mLbl(ev.id, g.code)) + (g.qty > 1 ? ' ×' + g.qty : '') + '<small>' + esc(g.st) + (g.n > 1 ? '・' + g.n + ' 筆訂單' : '') + '</small></div><button type="button" class="tk-chip d" data-act="wtab" data-w="m">✓ 已購</button></div>';
    }).join("");
    if (!od.length && mine.length && mi && mi.m.open) h += '<div class="foot pp"><div class="l">🎁 生日限定周邊<small>' + esc(["b", "h", "s"].filter(function (k) { return mi.m.items[k]; }).map(function (k) { return mNm(mi.m.items[k], k); }).join("・")) + (mCut(mi) ? '，預購至 ' + esc(mCut(mi)) : '') + '</small></div><button class="tk-chip o" data-act="m-open" data-ev="' + esc(ev.id) + '">加購</button></div>';
    return h;
  }
  /* ---- 單買周邊／海外寄送（彈窗） ---- */
  function mOpen(evId) {
    var mi = mInfo(evId); if (!mi) { S.mmTried[evId] = 0; return mEnsure(evId, function () { mOpen(evId); }); }
    var hasT = loggedIn() && ticketsFor(evId).length > 0;
    var me = meGet(), pn = me.name || (loggedIn() ? (lsGet("tk:nick") || "") : ""), pp = me.phone || (loggedIn() ? (lsGet("tk:phone") || "") : "");   // B387T：先用任何一頁填過的   // B378T：買過票的人，姓名和手機直接帶入（登出時會清掉）
    if (S.mx && S.mx.evId === evId) { var r1 = meFill(S.mx.pk || (S.mx.pk = {}), { name: "name", phone: "phone" }), r2 = meFill(S.mx.ship, { name: "name", phone: "phone", postal: "postal", addr: "addr" }); if (r1 || r2) S.mx.pre = true; }   // B387T：別頁剛改過的也帶過來
    if (!S.mx || S.mx.evId !== evId) {
      S.mx = { evId: evId, mode: (hasT || mV2(evId)) ? "pickup" : "ship", mq: 1, ship: { country: me.country || "", name: pn, phone: pp, postal: me.postal || "", addr: me.addr || "" }, pk: { name: pn, phone: pp }, pre: !!(pn || pp || me.addr), email: myEmail() || lsGet(K.email) || "" };
      var lastTry = mxLast(evId); if (lastTry) { S.mx.mode = lastTry.mode || S.mx.mode; S.mx.ship = Object.assign({}, S.mx.ship, lastTry.ship || {}); S.mx.pk = Object.assign({}, S.mx.pk, lastTry.pk || {}); S.mx.pre = true; }   // B379T：上次填過的資料
    }
    S.mx.err = ""; S.mx.bad = "";
    if (S.layers.indexOf("mxc") >= 0) mSheet(); else openLayer("mxc");   // B375T：整頁（跟卡包結帳頁同一個版型），不再用彈窗
  }
  function mTermsText(mode, v2) {
    return "周邊為預購商品，" + (mode === "ship" ? "活動後陸續寄出" : "生日會當天到8F A 廳旁長桌出示票券 QR 領取" /* B563T（CÉON 11/14）：領周邊只要出示票券 QR */) + "。依消費者保護法，收到商品前可隨時來信取消並全額退款；收到商品後 7 日內（現場領取以活動當天起算）可申請退貨退款。" +
      (mode === "ship" ? "採中華郵政 e 小包並提供追蹤號碼；寄出後超過 45 天仍未送達或物流顯示遺失，免費重寄一次；地址填寫錯誤或拒收退回需自付重寄運費；物流顯示已投遞恕不補寄；關稅與進口稅由收件人負擔。" : "");
  }
  /* ===== B375T（CÉON 11/01）：生日限定周邊購買頁＝卡包結帳頁的版型 =====
     一整頁：選商品 → 數量 → 取貨方式 → 左標籤右欄位的表單 → 小計／運費／合計 → 底部「前往付款」。訂單、庫存、付款流程跟原本的彈窗一樣。 */
  /* B384T（CÉON 11/02 看過示意圖）：周邊卡片的第二顆膠囊。剩 10 組以下＝紅色「剩 N 組（・至 M/D）」，限量先不顯示；
     否則「限量 N 組・售完為止」或「限量 N 組・至 M/D」。購買頁比較寬（wide）寫完整「預購至 M/D 23:59」。售完回 null（卡片本身寫已售完）。 */
  /* B481T（CÉON 11/10）：有限量的周邊，所有地方都寫「限量 N 組・剩 M 組」（不再只有剩 10 組以下才寫）；剩 10 組以下仍是紅色 */
  function mStockTx(it, en) { var cap = Number(it && it.cap) || 0, L = Number(it && it.left); if (!cap || !(L > 0)) return ""; return en ? "Limited to " + cap + " sets · " + L + " sets left" : "限量 " + cap + " 組・剩 " + L + " 組"; }   /* B532T（CÉON）：英文照中文逐字翻 */
  function mPill2(it, cut, en, wide) {
    if (!it || !(it.left > 0)) return null;
    var hot = it.left <= 10, cap = Number(it.cap) > 0;
    var due = cut ? (wide ? (en ? "pre-order until " + cut + " 23:59" : "預購至 " + cut + " 23:59") : (en ? "until " + cut : "至 " + cut)) : "";
    if (cap) return { t: mStockTx(it, en) + (due ? (en ? " · " : "・") + due : ""), cls: hot ? "hot" : "" };
    if (hot) return { t: (en ? it.left + " sets left" : "剩 " + it.left + " 組") + (due ? (en ? " · " : "・") + due : ""), cls: "hot" };
    return { t: due ? (en ? due.charAt(0).toUpperCase() + due.slice(1) : due.replace(/^至/, "預購至")) : (en ? "While stocks last" : "售完為止"), cls: "due" };
  }
  function mxHTML() {
    var o = S.mx; if (!o) return "";
    var mi = mInfo(o.evId), ev = buyEvent(o.evId) || {};
    if (!mi) return '<div class="cx9 cx9-c mx">' + cx9Bar("確認訂單") + '<p class="cx9-st">載入中…</p></div>';
    var hasT = loggedIn() && ticketsFor(o.evId).length > 0, v2 = mV2(o.evId), I = mi.m.items, busy = !!o.busy;
    if (o.mode === "pickup" && !hasT && !v2) o.mode = "ship";
    var ovs = !!o.mh;   /* B531T：選了含 6 號小卡的組合 → 只能寄送、寄送地區不能是台灣 */
    if (ovs) { o.mode = "ship"; o.ship = o.ship || {}; if (o.ship.country === "TW") o.ship.country = ""; }
    if (o.mode === "ship" && !ovs && !(o.ship || {}).country) { var cs0 = (mi.ship && mi.ship.countries) || []; o.ship = o.ship || {}; o.ship.country = cs0.some(function (x) { return x[0] === "TW"; }) ? "TW" : (cs0[0] ? cs0[0][0] : ""); }   // B381T：寄送預設台灣（跟卡包一致），運費和合計一進來就看得到
    var rmT = mPosterRoom(o.evId); if (rmT && rmT.left < 1 && o.mb) o.mb = false;   /* B551T：海報組已經買滿 → 先取消選取，下面的價格和按鈕才不會算進去 */
    var pick = o.mode === "pickup", r = mResolve(mi, mSel(o)), q = mQ(o.evId, o), mx = mQMax(o.evId, o), sh = o.ship, z = null, fee = pick ? 0 : null;
    if (!pick && sh.country) { var cc = mi.ship.countries.filter(function (x) { return x[0] === sh.country; })[0]; z = cc ? mi.ship.zones[cc[2]] : null; if (z) fee = Number(z[r ? r.code : "b"] || 0); }
    var sub = r ? r.price * q : 0, total = r && fee !== null ? sub + fee : null, day = md(ev.startAt), en = sxEN();
    var A = function (k) { return (o.bad && o.bad[k] ? ' aria-invalid="true" aria-describedby="cx9fe-' + k + '"' : '') + (CX9_REQ[k] ? ' aria-required="true"' : '') + (busy ? ' disabled' : ''); }; cx9FE = o.bad || {};   /* B399T：同上 */
    var item = function (k, solo) {   // solo：只有這一個商品，不用選，直接顯示
      var it = I[k]; if (!it) return "";
      var rmb = k === "b" ? mPosterRoom(o.evId) : null, noRoom = !!(rmb && rmb.left < 1);   // B551T
      var own = mOwned(o.evId, k) || noRoom, out = !(it.left > 0), on = solo ? !own && !out : !!o["m" + k] && !own && !out;
      if (noRoom && o["m" + k]) o["m" + k] = false;
      if (solo && on && !o["m" + k]) o["m" + k] = true;
      // B377T：單選（圓點＝只能選一個）；標籤：推薦、限量 N 組、剩 N；組合寫清楚「6 號小卡只隨組合」
      var tags = (k === "h" ? '<i class="mx-tag rec">' + (en ? "For overseas fans" : "海外粉絲專屬") + '</i>' : '') + (function () { var p2 = own ? null : mPill2(it, mCut(mi), en, true); return p2 ? '<i class="mx-tag' + (p2.cls ? " " + p2.cls : "") + '">' + esc(p2.t) + '</i>' : ''; })();   // B384T：推薦＋一顆（剩 ≤10 紅色「剩 N 組・預購至…」，否則「限量 N 組・售完為止／預購至…」）   // B381T：期限也放在商品卡上（原本只在小標旁）；B382T：推薦膠囊帶理由；後台沒給 cutoff 就寫「售完為止」，不自己編日期；B383T：有 cutoff 時期限與售完為止合成一顆
      var sub = out ? "已售完" : k === "b" && mInfo(o.evId) && mInfo(o.evId).ppt ? esc(mPosterTx(rmb, en)) : own ? "你已購買" : k === "h" ? (en ? "A3 poster set + No. 6 card · shipped to your home" : "A3 海報組 ＋ 6 號小卡・不能到場也收得到，寄到你家") : esc(it.perk || "");
      if (solo) return '<div class="cx9-sum1 mx-it solo' + (on ? " on" : "") + '" data-k="' + k + '">' + (it.img ? '<span class="mx-pic" data-mx="zoom" data-k="' + k + '" role="button" aria-label="放大圖片"><img src="' + esc(asset(it.img)) + '" alt=""><i>⤢</i></span>' : '') + '<span class="cx9-sum1-t"><b>' + esc(it.name) + '</b><span>' + nt(it.price) + '</span>' + (tags ? '<span class="mx-tags">' + tags + '</span>' : '') + '<small>' + sub + '</small></span></div>';
      return '<button type="button" role="radio" aria-checked="' + on + '" class="cx9-sum1 mx-it' + (on ? " on" : "") + '" data-mx="item" data-k="' + k + '"' + (own || out || busy ? " disabled" : "") + '><i aria-hidden="true"></i>' +
        (it.img ? '<span class="mx-pic" data-mx="zoom" data-k="' + k + '" role="button" aria-label="放大圖片"><img src="' + esc(asset(it.img)) + '" alt=""><i>⤢</i></span>' : '') + '<span class="cx9-sum1-t"><b>' + esc(it.name) + '</b><span>' + nt(it.price) + '</span>' + (tags ? '<span class="mx-tags">' + tags + '</span>' : '') + '<small>' + sub + '</small></span></button>';
    };
    var opts = (ovs && !sh.country ? '<option value="" selected disabled>' + (en ? "Choose a destination" : "請選擇寄送地區") + '</option>' : '') + mi.ship.countries.map(function (c) { var zz = mi.ship.zones[c[2]] || {}; if (ovs && c[0] === "TW") return ""; return '<option value="' + esc(c[0]) + '"' + (c[0] === sh.country ? " selected" : "") + '>' + esc(sxTr(c[1])) + (en ? " · Shipping " : "・運費 ") + nt(zz[r ? r.code : "b"] || 0) + '</option>'; }).join("");
    var tw = sh.country === "TW", noPostal = !sh.country || ["HK", "MO"].indexOf(sh.country) >= 0;   /* B563T（CÉON 11/14）：寄台灣也要填郵遞區號（後台本來就要），只有港澳不用 */
    var ctaTxt = busy ? "處理中…" : !r ? "請先選商品" : "前往付款 · " + (total === null ? nt(sub) : nt(total));
    var cut = mCut(mi);
    var h = '<div class="cx9 cx9-c mx">' + cx9Bar("生日限定周邊") +   // B377T：這頁還在選商品，不叫「確認訂單」
      (o.note ? '<p class="cx9-backnote" role="status">' + esc(o.note) + '</p>' : '') + '<h3 class="cx9-h3">' + (o.only ? "商品" : "選擇商品") + '</h3>' + (o.only && I[o.only] ? item(o.only, true) : item("b") + item("h")) + (I.h && (!o.only || o.only === "h") ? '<p class="mx-why" style="margin:12px 2px 0;font-size:15px;line-height:1.6;color:var(--mut,#b3aa9c)">' + (en ? "The No. 6 card set is for overseas fans who can’t come to the birthday party, and ships only to addresses outside Taiwan. Fans in Taiwan, please choose the A3 poster set." : "A3 海報組＋6 號小卡是給不能來生日會的海外粉絲，只寄送台灣以外的地址。台灣粉絲請選 A3 海報組。") /* B563T（CÉON 11/14）：A3 海報組可以現場領，也可以寄台灣 */ + '</p>' : '') +
      (r && r.code === "s" ? '<p class="mx-set">兩件一起買，自動變成 <b>' + esc(I.s.name) + ' ' + nt(I.s.price) + '</b></p>' : '') +
      (v2 && r ? '<div class="mx-qty"><span>數量</span><div class="cx9-qty"><button type="button" data-mx="minus" aria-label="減少一組"' + (q <= 1 || busy ? " disabled" : "") + '>−</button><output aria-live="polite" aria-label="數量">' + q + '</output><button type="button" data-mx="plus" aria-label="增加一組"' + (q >= mx || busy ? " disabled" : "") + '>＋</button></div><small>' + (mTicketCap(o) < 99 && S.buy && (o === S.buy || o === S.pre) ? '每張票可加購 1 組' : (r && r.code === "b" && mInfo(o.evId) && mInfo(o.evId).ppt) ? (en ? '1 set per ticket' : '每張票 1 組') : '每筆最多 ' + MQ_MAX + ' 組') + '</small></div>' : '') +
      '<h3 class="cx9-h3">取貨方式</h3><div class="cx9-mth" role="radiogroup" aria-label="取貨方式">' +
        '<button type="button" role="radio" aria-checked="' + pick + '" class="' + (pick ? "on" : "") + '" data-mx="m-pick"' + ((hasT || v2) && !ovs ? "" : " disabled") + (busy ? " disabled" : "") + '><i aria-hidden="true"></i><span><b>現場領取</b><small>' + (ovs ? (en ? "This set is for overseas fans · shipping only" : "這組給海外粉絲，只能寄送") : v2 || hasT ? esc(day) + (en ? " · Free" : " 當天・免運") : "需持有這場門票") + '</small></span></button>' +
        '<button type="button" role="radio" aria-checked="' + !pick + '" class="' + (pick ? "" : "on") + '" data-mx="m-ship"' + (busy ? " disabled" : "") + '><i aria-hidden="true"></i><span><b>寄送</b><small>' + (v2 ? (en ? "From NT$250" : "運費 NT$250 起") : "運費依地區計算") + '</small></span></button></div>' +
      (pick ? '<div class="cx9-total"><div class="tot"><span>合計<small>現場領取・免運</small></span><b>' + (r ? nt(sub) : "—") + '</b></div></div>'   // B377T：現場領取永遠免運，一行就好；B381T：合計卡搬到取貨方式正下方
        : '<div class="cx9-total"><div><span>商品小計</span><b>' + (r ? nt(sub) : "—") + '</b></div><div><span>運費</span><b>' + (fee === null ? "選地區後顯示" : nt(fee)) + '</b></div><div class="tot"><span>合計</span><b>' + (total === null ? "—" : nt(total)) + '</b></div></div>') +
      '<div class="cx9-hold cx9-hold-b">按「前往付款」後名額保留 3 分鐘，逾時讓給下一位<button type="button" class="cx9-hold-ln" data-mx="terms">・購買須知</button></div>' +   // B396T：從付款列搬到合計下面，付款列只留按鈕
      '<h3 class="cx9-h3">' + (pick ? "領取人資料" : "寄送資料") + (o.pre ? '<small>' + (loggedIn() ? '已帶入你之前填過的資料，Email 以外都可以改' : '已帶入你之前填過的資料，可以改') + '</small>' : '') + '</h3><div class="cx9-form">';
    if (pick && v2) h += cx9Row("pk-name", "姓名", '<input data-mf="pk-name" autocomplete="name" maxlength="60" placeholder="訂單聯絡用" value="' + esc((o.pk || {}).name || "") + '"' + A("pk-name") + '>') + /* B563T（CÉON 11/14）：現場領取只看票券 QR；姓名手機是訂單聯絡用（跟後台 m73 同一個說法），欄位照舊要填 */
      cx9Row("pk-phone", "手機", '<input data-mf="pk-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" placeholder="請輸入手機號碼" value="' + esc((o.pk || {}).phone || "") + '"' + A("pk-phone") + '>');
    if (!pick) h += cx9Row("country", "寄送地區", '<select data-mf="country"' + A("country") + '>' + opts + '</select>') +
      cx9Row("name", "收件人姓名", '<input data-mf="name" autocomplete="name" maxlength="60" placeholder="請輸入收件人姓名" value="' + esc(sh.name || "") + '"' + A("name") + '>') +
      cx9Row("phone", "手機", '<input data-mf="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" placeholder="' + (sh.country && !tw ? "含國碼，如 +852…" : "請輸入手機號碼") + '" value="' + esc(sh.phone || "") + '"' + A("phone") + '>') +
      cx9Row("postal", "郵遞區號", '<input data-mf="postal" autocomplete="postal-code" maxlength="16" placeholder="' + (noPostal ? "選填" : "必填") + '" value="' + esc(sh.postal || "") + '"' + A("postal") + (noPostal ? '' : ' aria-required="true"') + '>') +
      cx9Row("addr", "地址", '<textarea data-mf="addr" rows="2" autocomplete="street-address" maxlength="160" placeholder="' + (sh.country && !tw ? "街道、門牌、樓層、城市" : "請輸入詳細地址") + '"' + A("addr") + '>' + esc(sh.addr || "") + '</textarea>');
    h += loggedIn() ? cx9Row("email", "Email", '<span class="mx-ro">' + esc(maskEmail(myEmail())) + '<small class="mx-ro-h">這是你登入的帳號，不能改。要換 Email，請先登出，再用另一個 Email 登入。</small></span>')   // B499T
      : cx9Row("email", "Email", '<input data-mf="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="訂單確認信會寄到這裡" value="' + esc(o.email || "") + '"' + A("email") + '>');
    { var ix = o.inv || (o.inv = invGetSaved()), it2 = ix.t || "mail";   // B496T：電子發票
      h += cx9Row("inv-t", en ? "E-invoice" : "電子發票", '<span class="mx-ro">' + (en ? "Emailed to you" : "寄到你的 Email") + '</span>');   /* B572T（CÉON 11/15）：只寄 Email，不給選 */
      if (it2 !== "mail") h += cx9Row("inv-v", invLbl(it2), '<input data-mf="inv-v" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" inputmode="' + (it2 === "bar" ? "text" : "numeric") + '" placeholder="' + esc(invPh(it2)) + '" value="' + esc(ix.v || "") + '"' + A("inv-v") + '>');
      if (it2 === "ubn") h += cx9Row("inv-n", en ? "Company name" : "公司抬頭", '<input data-mf="inv-n" autocomplete="organization" maxlength="60" placeholder="' + (en ? "Optional" : "可不填") + '" value="' + esc(ix.n || "") + '"' + A("inv-n") + '>'); }
    h += '</div>' +
      '<p class="cx9-err" role="alert"' + (o.err ? '' : ' hidden') + '>' + esc(o.err || "") + '</p>' +
      '<ul class="cx9-note"><li>' + (pick ? (en ? "On " + esc(day) + ", show your ticket QR at the long table beside Hall A (8F) to pick up." : esc(day) + " 生日會當天，到8F A 廳旁長桌出示票券 QR 領取。") /* B563T（CÉON 11/14）：領周邊只要出示票券 QR */ : "活動後以中華郵政 e 小包寄出，寄出會再寄信給你追蹤號碼。") + '</li>' +
        '<li>收件資料要修改，請來信 heartbeats0693@gmail.com。</li><li>' + REFUND_TX + '</li><li>' + esc(invHint((o.inv && o.inv.t) || "mail")) + '</li></ul>' + /* B565T */
      '<details class="cx9-acc"><summary>購買須知</summary><div class="cx9-acc-b"><p>' + esc(mTermsText(o.mode, v2)) + '</p><p>' + REFUND_TX + '</p></div></details>' + /* B565T */
      payEnNote() + '<div class="cx9-foot"><button type="button" class="cx9-cta' + pmCls(busy, o.busyAt, o.failAt) + '" data-mx="pay"' + (!r || busy ? " disabled" : "") + (busy ? ' aria-busy="true"' : '') + '>' + pmInner(busy, ctaTxt) + '</button></div></div>';
    return h;
  }
  function mSheet() { var el = layerEl("mxc"); if (!el || !S.mx) return; var sc = el.scrollTop, fa = fxSnap(el); el.innerHTML = mxHTML(); el.scrollTop = sc; fxAfter(el, fa); }
  function mxPayBtn() { var el = layerEl("mxc"); return el && el.querySelector('[data-mx="pay"]'); }
  function mxFail(m, field) {   // B382T：m 可以是 {欄位: 訊息}（一次標出所有錯的欄位，捲到第一欄）；字串＋欄位名＝只標那一欄；字串沒欄位＝整頁訊息
    var o = S.mx; if (!o) return;
    var bad = m && typeof m === "object" ? m : null; if (!bad && field) { bad = {}; bad[field] = m; }
    o.err = bad ? "" : m; o.bad = bad; mSheet();
    var el = layerEl("mxc"); if (!el) return;
    var first = bad ? Object.keys(bad)[0] : "";
    var t = first ? el.querySelector('[data-mf="' + first + '"]') : null;
    try { (t || el.querySelector(".cx9-err")).scrollIntoView({ block: bad && Object.keys(bad).length > 1 ? "start" : "center", behavior: "smooth" }); } catch (x) {}   // B383T：多欄同時錯→第一欄靠上，後面的錯誤說明不被黏底列遮住
    if (t && t.focus) setTimeout(function () { try { t.focus({ preventScroll: true }); } catch (x) {} }, 350);   // B399T：跟購票一樣，捲完直接點進第一個沒填的欄位
  }
  function mxClick(e) {
    var b = e.target.closest && e.target.closest("[data-mx]"), o = S.mx; if (!b || b.disabled || !o) return;
    var a = b.getAttribute("data-mx");
    if (a === "zoom") { e.stopPropagation(); return mxZoom(b.getAttribute("data-k")); }   // B378T：點圖放大，不影響選擇
    if (a === "item") { var k = b.getAttribute("data-k"); if (mOwned(o.evId, k)) return; if (k === "b") { var rmx = mPosterRoom(o.evId); if (rmx && rmx.left < 1) return; } o.mb = k === "b"; o.mh = k === "h"; o.err = ""; o.bad = null; hap(8); mSheet(); var L5 = layerEl("mxc"); dotPop(L5 && L5.querySelector('.mx-it.on[data-k="' + k + '"] > i')); return; }   // B377T：單選
    if (a === "minus" || a === "plus") { o.mq = Math.max(1, Math.min(mQ(o.evId, o) + (a === "plus" ? 1 : -1), mQMax(o.evId, o))); hap(6); return mSheet(); }
    if (a === "m-pick" || a === "m-ship") { var was = o.mode; o.mode = a === "m-pick" ? "pickup" : "ship"; o.err = ""; o.bad = null; mSheet(); if (was !== o.mode) { hap(8); var L4 = layerEl("mxc"); dotPop(L4 && L4.querySelector(".cx9-mth .on > i")); } return; }   // B385T：圓點彈一下
    if (a === "terms") return cx9OpenAcc(layerEl("mxc"));   // B383T：提示列尾端「購買須知」→ 展開下方摺疊並捲過去
    if (a === "pay") return mPay(b);
  }
  function mxZoom(k) {   // B378T：全螢幕看商品圖，左右滑切換，點一下關閉
    var o = S.mx, mi = o && mInfo(o.evId); if (!mi) return;
    var ks = (o.only ? [o.only] : ["b", "h"]).filter(function (x) { return mi.m.items[x] && mi.m.items[x].img; }); if (!ks.length) return;
    var old = document.getElementById("mx-zoom"); if (old) old.remove();
    var z = document.createElement("div"); z.id = "mx-zoom"; z.className = "mx-zoom"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "商品圖片");
    z.innerHTML = '<div class="mx-zoom-tr">' + ks.map(function (x) { var it = mi.m.items[x]; return '<figure data-k="' + x + '"><img src="' + esc(asset(it.img)) + '" alt="' + esc(it.name) + '"><figcaption>' + esc(it.name) + '</figcaption></figure>'; }).join("") + '</div>' +
      (ks.length > 1 ? '<div class="mx-zoom-dots">' + ks.map(function (x) { return '<i data-k="' + x + '"' + (x === k ? ' class="on"' : '') + '></i>'; }).join("") + '</div>' : '') + '<button type="button" class="mx-zoom-x" aria-label="關閉">✕</button><div class="mx-zoom-hint">點一下關閉</div>';
    document.body.appendChild(z);
    var tr = z.querySelector(".mx-zoom-tr"), fig = tr.querySelector('figure[data-k="' + k + '"]'); if (fig) tr.scrollLeft = fig.offsetLeft;
    tr.addEventListener("scroll", function () { var i = Math.round(tr.scrollLeft / tr.clientWidth); z.querySelectorAll(".mx-zoom-dots i").forEach(function (d, j) { d.classList.toggle("on", j === i); }); }, { passive: true });
    var onKey = function (ev) { if (ev.key === "Escape") close(); };
    var close = function () { z.classList.add("out"); setTimeout(function () { z.remove(); }, 180); document.removeEventListener("keydown", onKey); };
    z.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(function () { z.classList.add("in"); });
  }
  function mxInput(e) {
    var o = S.mx, k = e.target.getAttribute && e.target.getAttribute("data-mf"); if (!o || !k) return;
    var v = e.target.value;
    if (k.indexOf("inv-") === 0) {   // B496T：電子發票欄
      o.inv = o.inv || invGetSaved(); o.inv[k.slice(4)] = v;
      if (o.bad && o.bad["inv-v"]) { delete o.bad["inv-v"]; e.target.removeAttribute("aria-invalid"); cx9RowOK(e.target); }
      if (k === "inv-t" && e.type === "change") { o.inv = { t: v }; o.err = ""; mSheet(); }
      return;
    }
    if (k === "email") o.email = v.trim().toLowerCase(); else if (k.indexOf("pk-") === 0) { o.pk = o.pk || {}; o.pk[k.slice(3)] = v; } else o.ship[k] = v;
    var mk = k.replace(/^pk-/, ""); if (/^(name|phone|postal|addr|country)$/.test(mk)) { var pt = {}; pt[mk] = v; meSet(pt); }   // B387T：記住，別頁帶入
    if (o.bad && o.bad[k]) { delete o.bad[k]; e.target.removeAttribute("aria-invalid"); cx9RowOK(e.target); }   // B382T：這一欄開始改就把紅框和說明拿掉
    if (k === "country" && e.type === "change") { o.err = ""; mSheet(); }
  }
  function mSheetAct(a, el) {
    var o = S.mx; if (!o || !el) return;
    if (a === "m-t") { var k = el.getAttribute("data-k"); if (mOwned(o.evId, k)) return; o["m" + k] = !o["m" + k]; hap(8); return mSheet(); }
    if (a === "m-mode") { if (el.disabled) return; o.mode = el.getAttribute("data-m"); return mSheet(); }
    if (a === "m-mq") { o.mq = Math.max(1, Math.min(mQ(o.evId, o) + Number(el.getAttribute("data-d") || 0), mQMax(o.evId, o))); hap(6); return mSheet(); }
    if (a === "m-pay") return mPay(el);
  }
  function testPaymentForm(form) {   // B497T（CÉON 11/11）：測試站暫時開放真付款（30 元真實測試），仍只准綠界的付款頁；測完要改回只准 payment-stage
    if (!form) throw new Error("missing_payment_form");
    var action = new URL(form.getAttribute("action") || "", location.href);
    if (TKAPI === "test" && (["https://payment-stage.ecpay.com.tw", "https://payment.ecpay.com.tw"].indexOf(action.origin) < 0 || action.pathname !== "/Cashier/AioCheckOut/V5" || String(form.getAttribute("method") || "get").toLowerCase() !== "post")) throw new Error("test_payment_only");
    return form;
  }
  /* B563T（後台 m73）：買 A3 海報組要先用買票的 email 登入。後台回 need_login → 開跟選位同一套的 Email 驗證碼登入；登入完留在這一頁，再按一次前往付款。
     手機裡原本的登入已經不能用（過期，或跟這筆的 email 不同）就先清掉，跟 seatRelogin 一樣 */
  function mLogin(why) {
    var en = sxEN();
    if (S.session) { S.session = null; lsSet(K.sess, null); if (S.mx) mSheet(); }
    sheet('<h3>' + (en ? "Sign in to buy the poster set" : "登入後才能買 A3 海報組") + '</h3>' + (why ? '<p style="margin:8px 0 0;font-size:15px;line-height:1.6;color:rgba(255,255,255,.82)">' + esc(sxTr(why)) + '</p>' : '') +
      loginPartHTML(en ? "Sign in" : "登入") + '<button class="tk-btn g" data-sact="close">' + (en ? "Cancel" : "取消") + '</button>');
    bindLogin2(function () {
      closeSheet(); if (S.mx) { S.mx.err = ""; S.mx.bad = null; }
      loadMine(true).then(function () { if (S.mx) mSheet(); });   // 票夾載回來再重畫：海報組「每張票 1 組」要看有幾張票
      toast(en ? "Signed in. Tap Pay again." : "已登入，請再按一次前往付款。");
    });
  }
  function mPay(btn) {
    var o = S.mx; if (!o || o.busy) return;
    var att = o.att = (o.att || 0) + 1;
    function currentAttempt() { return S.mx === o && o.att === att && S.layers.indexOf("mxc") >= 0; }
    var code = mSel(o); if (!code) return mxFail("請先選商品");
    var v2 = mV2(o.evId), pk = o.pk || {}, sh = o.ship, email = loggedIn() ? myEmail() : (o.email || ""), c, bad = {};   // B382T：照表單順序收集所有錯的欄位
    if (o.mode === "pickup" && v2) {   // B375T：現場領取用跟買票一樣嚴格的手機檢查（台灣 09 開頭 10 碼；海外 +國碼）
      if (!String(pk.name || "").trim()) bad["pk-name"] = "請填姓名（訂單聯絡用）";   /* B563T */
      c = phoneCheck(pk.phone); if (c.err) bad["pk-phone"] = c.err;
    }
    if (code !== "b" && (o.mode !== "ship" || sh.country === "TW")) bad.country = "A3 海報組＋6 號小卡是給海外粉絲的，只寄送台灣以外的地址";   // B531T：跟後台 m71 同一條
    if (o.mode === "ship") {
      if (!sh.country) bad.country = "請選寄送地區";
      if (!String(sh.name || "").trim()) bad.name = "請填收件人姓名";
      if (String(sh.phone || "").replace(/[^0-9]/g, "").length < 8) bad.phone = sh.phone ? "手機號碼看起來不完整" : "請填手機";
      if (["HK", "MO"].indexOf(sh.country) < 0 && !String(sh.postal || "").trim()) bad.postal = sh.country === "TW" ? (sxEN() ? "Please enter the postal code" : "請填郵遞區號") : "海外寄送請填郵遞區號";   /* B563T：台灣也必填，錯了標在欄位下面（以前前端放行、後台才退回，欄位沒有標紅） */
      if (!String(sh.addr || "").trim()) bad.addr = "請填地址";
    }
    if (!loggedIn()) { c = emailCheck(email); if (c.err) bad.email = c.err; else email = String(email).trim().toLowerCase(); }
    else if (!email) return mxFail("找不到登入的 email，請重新登入");   // 登入的 email 由後台給，格式後台已檢查
    var ivr = invCheck(o.inv || invGetSaved()); if (ivr.err) bad["inv-v"] = ivr.err; else invSave(ivr.inv);   // B496T：電子發票
    if (Object.keys(bad).length) return mxFail(bad);   // B382T：一次標出所有錯的欄位
    lsSet(K.email, email);
    try { localStorage.setItem("tk:mxlast", JSON.stringify({ evId: o.evId, code: code, qty: mQ(o.evId, o), mode: o.mode, ship: o.ship, pk: o.pk || {}, at: Date.now() })); } catch (e) {}   // B379T：回來重新付款時資料還在
    var payTimer;
    var reset = function (m) { clearTimeout(payTimer); if (!currentAttempt()) return; o.busy = false; if (m) { o.failAt = Date.now(); hap([30, 30, 30]); mxFail(m); } else mSheet(); };   // B385T：失敗時按鈕彈回並晃一下
    o.busy = true; o.busyAt = Date.now(); o.err = ""; o.bad = null; mSheet(); hap(8);   // B385T：按鈕縮成圓形轉圈
    var ship = o.mode === "ship" ? { country: sh.country, name: String(sh.name || "").trim(), phone: String(sh.phone || "").trim(), postal: String(sh.postal || "").trim(), addr: String(sh.addr || "").trim() } : (v2 ? { name: String(pk.name || "").trim(), phone: phoneCheck(pk.phone).v || String(pk.phone || "").trim() } : null);
    var body = { eventId: o.evId, code: code, mode: o.mode, email: email, session: S.session || "", ship: ship };
    if (v2) body.qty = mQ(o.evId, o);
    payTimer = setTimeout(function () { if (!currentAttempt()) return; reset("付款頁開不起來，請稍後再試"); o.att = (o.att || 0) + 1;   /* B563T：逾時＝這一次作廢。以前沒作廢，畫面已經說開不起來，慢到的回覆還是會把人帶去綠界 */ }, 15000);
    api("/ticket/merch/draft", body).then(function (j) {
      if (!currentAttempt()) return;
      if (j && j.error === "need_login") { reset(j.message || (sxEN() ? "Please sign in with the email you bought your ticket with." : "請先用買票的 email 登入。")); mLogin(j.message); return; }   /* B563T（後台 m73）：買 A3 海報組要先登入 */
      if (!j || !j.ok) return reset((j && j.message) || "無法建立訂單，請稍後再試");
      try { var rsv = mResolve(mInfo(o.evId), j.code || code), qn = body.qty || 1, fee0 = 0;   // B381T：記下數量和金額，沒付款回來的窗要寫
        if (o.mode === "ship" && sh.country && rsv) { var mi0 = mInfo(o.evId), cc0 = mi0.ship.countries.filter(function (x) { return x[0] === sh.country; })[0], z0 = cc0 ? mi0.ship.zones[cc0[2]] : null; if (z0) fee0 = Number(z0[rsv.code] || 0); }
        mRemember({ evId: o.evId, code: j.code, label: j.label, img: ((mInfo(o.evId) || {}).m || {}).items && (((mInfo(o.evId).m.items || {})[j.code] || {}).img) || "", mode: o.mode, email: email, at: Date.now(), qty: qn, amt: Number(j.amount || j.total) || (rsv ? rsv.price * qn + fee0 : 0) }); } catch (e) {}
      if (C.demo) { clearTimeout(payTimer); demoBuyMerch(email, o.evId, j.code, o.mode, ship, body.qty || 1); pmDone(mxPayBtn(), function () { o.busy = false; mAwait(); }); return; }   // B378T：示範也走同一條「落在訂單卡」的路
      var back2 = (location.pathname || "/").replace(/^\//, "").slice(0, 40);
      fetch(C.api + "/ecpay/create", { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ productKey: j.productKey, email: email, session: S.session || undefined   /* B563T（後台 m73）：周邊建付款也帶登入 */, back: back2, name: "", lang: sxEN() ? "en" : "", inv: ivr.inv }) })
        .then(function (r) { return r.text(); })
        .then(function (html) {
          if (!currentAttempt()) return;
          var doc = new DOMParser().parseFromString(html, "text/html"), form = doc.querySelector("form");
          if (!form) { try { var jj = JSON.parse(html);
            if (jj && jj.error === "prev_paid") {   /* B518T：上一筆其實已經付成功 → 不當失敗，直接走付款成功那條路（同 mBackUnpaid 背景查到已付款） */
              clearTimeout(payTimer); o.att++; o.busy = false; o.err = ""; o.note = ""; mSheet();
              var mp0 = mPending(); if (mp0 && jj.no) { mp0.no = String(jj.no); mRemember(mp0); }
              toast(sxTr(jj.message || PREV_PAID_TX)); hap(20); o0waited = true; return mAwait();
            }
            if (jj && jj.error === "need_login") { reset(jj.message || (sxEN() ? "Please sign in with the email you bought your ticket with." : "請先用買票的 email 登入。")); mLogin(jj.message); return; }   /* B563T */
            if (jj && jj.message) return reset(jj.message); } catch (e) {} throw 0; }
          testPaymentForm(form); var f = document.importNode(form, true); f.style.display = "none";
          try { var mp = mPending(); var mn = (f.querySelector('[name="MerchantTradeNo"]') || {}).value || ""; if (mp && mn) { mp.no = mn; mRemember(mp); } } catch (e) {}
          clearTimeout(payTimer); BOOT_QS = ""; document.body.appendChild(f); pmGo(mxPayBtn(), function () { f.submit(); });   /* B473T：同買票 */
        }).catch(function () { reset("付款頁開不起來，請稍後再試"); });
    }).catch(function () { reset("連不上伺服器"); });
  }
  /* ---- 付款回來 ---- */
  // Local recovery covers reopen in the SAME browser. Safari and PWA remain separate.
  function mRemember(p) {
    try { sessionStorage.setItem("tk225:m", JSON.stringify(p)); } catch (e) {}
    try { localStorage.setItem("tk225:m", JSON.stringify(p)); } catch (e) {}
  }
  function mPending() {
    var all = [];
    ["sessionStorage", "localStorage"].forEach(function (name) {
      try { var st = window[name]; var p = JSON.parse(st.getItem("tk225:m") || "null");
        if (p && p.evId && p.email && Number.isFinite(p.at) && Date.now() >= p.at && Date.now() - p.at < 3 * 3600e3) all.push(p);
      } catch (e) {}
    });
    all.sort(function (a, b) { return b.at - a.at; });
    return all[0] || null;
  }
  function mForget(p) {
    ["sessionStorage", "localStorage"].forEach(function (name) { try {
      var st = window[name]; var saved = JSON.parse(st.getItem("tk225:m") || "null");
      if (saved && saved.at === p.at && saved.no === p.no) st.removeItem("tk225:m");
    } catch (e) {} });
  }
  /* B462T（CÉON 11/08）：從綠界回來、後台說還沒付款 → 馬上回到原本的周邊結帳頁（資料都還在），上方說明一句。
     綠界通知有時晚幾秒到，所以背景再每 2 秒問一次、最多 20 秒；真的付了就自動跳到購買成功。20 秒後還是沒付，就不再記這筆（名額 3 分鐘後自動讓出） */
  function mBackUnpaid(p) {
    if (window.__skySplashGo) setTimeout(window.__skySplashGo, 0);   // B469T：回到原本的頁面就收開場畫面（買票、周邊、卡包同一套）
    closeSheet(); payCover(false);
    var last = mxLast(p.evId); S.mx = null; mOpen(p.evId);
    if (S.mx) { if (last && last.code) { S.mx.mb = last.code === "b" || last.code === "bh"; S.mx.mh = last.code === "h" || last.code === "bh"; S.mx.only = /^[bh]$/.test(last.code) ? last.code : null; }
      S.mx.note = "這筆還沒付款，不會扣款，資料都還在。要買就再按一次前往付款；如果剛剛其實已經付款，幾秒內會自動跳到購買成功，請不要再付一次。"; mSheet(); }
    var t0 = Date.now(), gone = function () { var c = mPending(); return !c || c.at !== p.at || c.no !== p.no; };
    (function bg() {
      if (gone()) return;
      if (Date.now() - t0 > confirmMs()) { mForget(p); if (S.mx) { S.mx.note = ""; mSheet(); } return; }
      setTimeout(function () {
        if (gone()) return;
        apiT("/ticket/order", { no: p.no, email: p.email }).then(function (j) { if (j && j.ok && j.order && j.order.paid) { o0waited = true; return mAwait(); } bg(); }).catch(bg);
      }, CONFIRM_STEP);
    })();
  }
  var o0waited = false;
  function mUnbusy() { var o = S.mx; if (o && o.busy) { o.att = (o.att || 0) + 1; o.busy = false; mSheet(); } }   // B518T（T3）：上一頁回來時付款鈕還在轉圈；出了有按鈕的畫面就把它放開，關掉後可以再按
  function mAwait(sure) {
    var p = mPending(); if (!p) return mRecover();
    if (!sure && !o0waited && !C.demo) {   // B465T：先不出轉圈畫面，背景問一次；沒付就直接回結帳頁
      var tag = S.mSilent = {};
      return apiT("/ticket/order", { no: p.no, email: p.email }).then(function (j) { return j; }).catch(function () { return null; }).then(function (j) {
        if (S.mSilent !== tag) return; S.mSilent = null;
        if (j && j.ok && j.order && j.order.paid === false) return mBackUnpaid(p);
        mAwait(true);
      });
    }
    var tries = 0, confirmed = false, timer, t0 = Date.now(), waitMode = o0waited; o0waited = false;   // B462T：背景確認到「付了」才回來的，照舊等
    sheet('<div class="tk-big tkm-flow"><div class="tk-spin"></div><h3>正在確認付款，請稍等一下。</h3><div class="tk-hint">綠界已經付款的話，通常幾秒內就會確認，別關掉這個畫面。</div></div>');
    var revision = sheetRevision;
    function live() { var current = mPending(); return sheetRevision === revision && current && current.at === p.at && current.no === p.no; }
    function slow() { if (!live()) return; mUnbusy(); sheet('<div class="tk-big tkm-flow"><h3>' + (confirmed ? '付款已確認，訂單處理中' : '付款狀態確認中') + '</h3><div class="tk-hint">若已完成付款，請勿重複購買。可稍後重新確認或查看訂單。</div>' + (confirmed ? '' : holdHTML(p.at)) + '</div><button class="tk-btn p" data-sact="m-recheck">重新確認</button><button class="tk-btn g" data-sact="m-orders">查看我的訂單</button><button class="tk-btn g" data-sact="close">關閉</button>'); }
    function paid(mailed) {
      if (!live()) return;
      mForget(p);
      var art = "";
      try { var img = new URL(p.img || "", location.href); if (p.img && (img.origin === location.origin || img.protocol === "https:")) art = img.href; } catch (e) {}
      /* B418T：付完先看購買成功摘要（買了什麼、怎麼領、金額），按「查看周邊訂單」才到我的票；不再用橫幅 */
      S.justBoughtM = { no: p.no || "", at: Date.now(), evId: p.evId };
      closeSheet();
      var sd = { kind: "merch", evId: p.evId, no: p.no || "", label: p.label || MLBL[p.code] || "", code: p.code || "", qty: Number(p.qty) || 1, mode: p.mode || "pickup", amt: Number(p.amt) || 0, img: art, emailed: !!mailed };
      var land = function () { sumLand(sd); };
      mEnsure(p.evId);
      Promise.all([loadMine(true), mLoadMine()]).then(land, land);
    }
    if (C.demo) return paid(false);
    if (!p.no) return slow();
    function later() { if (!live()) return; if (++tries >= (confirmed ? 8 : 3)) return slow(); setTimeout(poll, 1800); }   // B379T：後台沒說已付款就最多等 5 秒
    function poll() {
      if (!live()) return;
      var settled = false;
      timer = setTimeout(function () { if (settled) return; settled = true; slow(); }, RET_MS);   // B518T：12 秒 → 7 秒，後台很慢時早一點給按鈕
      apiT("/ticket/order", { no: p.no, email: p.email }).then(function (j) {
        if (settled) return; settled = true; clearTimeout(timer);
        if (!live()) return;
        if (j && j.ok && j.order && j.order.paid && j.order.ticket === "none" && j.order.eventId === p.evId) {
          confirmed = true;
          if (j.order.merch === "recorded") return paid(j.order.emailed);
          if (j.order.merch === "failed") mUnbusy();
          if (j.order.merch === "failed" && j.order.late) return sheet('<div class="tk-big tkm-flow"><h3>付款超過 3 分鐘，商品已讓給下一位</h3><div class="tk-hint">這筆付款會全額退款，請不要重複購買。主辦會盡快用 email 聯絡你。</div></div><button class="tk-btn g" data-sact="close">關閉</button>');   // B363T
          if (j.order.merch === "failed") return sheet('<div class="tk-big tkm-flow"><h3>付款已確認，訂單需協助</h3><div class="tk-hint">請勿再次付款。請聯絡客服核對這筆訂單。</div></div><a class="tk-btn p" href="mailto:heartbeats0693@gmail.com">聯絡客服</a><button class="tk-btn g" data-sact="m-orders">查看我的訂單</button><button class="tk-btn g" data-sact="close">關閉</button>');
        }
        if (j && j.ok && j.order && j.order.paid === false) {   // B379T：沒付就直說 → B401T：後台可能還沒收到綠界通知，先每 2 秒再問、最多等 20 秒
          if (!waitMode) return mBackUnpaid(p);   // B462T（CÉON 11/08）：從綠界沒付款就回來，不再卡在轉圈，直接回到原本的結帳頁；背景再確認
          if (Date.now() - t0 < confirmMs()) { setTimeout(poll, CONFIRM_STEP); return; }
          mUnbusy(); return unpaidSheet({ kind: "merch", evId: p.evId, startMs: p.at || Date.now(), no: p.no, email: p.email, label: p.label, code: p.code, qty: p.qty, amt: p.amt, waited: true });
        }
        later();
      }).catch(function () { if (settled) return; settled = true; clearTimeout(timer); later(); });
    }
    poll();
  }
  /* B379T（CÉON 11/02）：去了綠界沒付就回來 → 不停在「確認中」。照實說「還沒收到付款」＋保留倒數，
     「重新付款」回到結帳頁（資料都還在，再按一次前往付款；綠界不接受同一個訂單編號再付，所以會是新的一筆），「不買了」把名額讓出、回上一頁 */
  function unpaidLine(o) {   // B381T：這張窗要寫清楚是哪一筆、幾件、多少錢（不放 email 等個資）
    var en = sxEN(), qty = Math.max(1, Number(o.qty) || 1), amt = Number(o.amt) || 0, name = "", ev = buyEvent(o.evId) || eventById(o.evId) || {};
    if (o.kind === "merch") { var mi = mInfo(o.evId), rr = mi && o.code ? mResolve(mi, o.code) : null; name = o.label || (rr && rr.label) || (o.code ? mLbl(o.evId, o.code) : ""); if (!amt && rr) amt = Number(rr.price || 0) * qty; }
    else { var tier = (ev.tiers || []).filter(function (t) { return t.key === o.tier; })[0] || (ev.tiers || [])[0]; name = is14(o.evId) ? o14L("CHANCE 出道十年 首場演唱會", "CHANCE · First Solo Concert") + " " + (tier ? o14Name(tier) : o14L("門票", "ticket")) : en ? ((/[\u3400-\u9fff]/.test(ev.name || "") ? (sxTr(String(ev.name || "").replace(/（[^）]*）/g, "")) || "") : (ev.name || "")) .replace(/^(?=.*[\u3400-\u9fff]).*$/, "CHANCE Birthday Party") || "CHANCE") + " " + (tier ? sxTr(tier.name).replace(/^(?=.*[\u3400-\u9fff]).*$/, "ticket") : "ticket") : (ev.name || "CHANCE") + " " + (tier ? tier.name : "門票");   /* B525T：英文版品名不夾中文（中文版不變） */ if (!amt && tier) amt = Number(tier.price || 0) * qty; if (o.mc) name += " ＋ " + mLbl(o.evId, o.mc) + (o.mq > 1 ? " × " + o.mq : ""); }   // B386T：有加購周邊要寫出來，金額用當時的合計
    if (!name) return "";
    return '<div class="tk-unpaid-ord"><b>' + esc(name) + (o.kind === "merch" || !o.mc ? ' × ' + qty : '') + '</b>' + (amt ? '<span>' + nt(amt) + '</span>' : '') + '</div>';
  }
  var IC_CARD = '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="26" height="18" rx="3"/><path d="M3 12.5h26M8 20h7"/></svg>';
  var IC_SVG = function (d) { return '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };   // B383T：卡包商品頁的小圖示（卡車／地球／禮物），線條金色 17px
  var IC_TRUCK = IC_SVG('<path d="M2.5 7.5h11v8h-11z"/><path d="M13.5 10.5h3.6l2.9 3v2h-6.5z"/><circle cx="6.5" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>');
  var IC_GLOBE = IC_SVG('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>');
  var IC_GIFT = IC_SVG('<rect x="3.5" y="9" width="17" height="11" rx="1.5"/><path d="M3.5 13h17M12 9v11"/><path d="M12 9c-2.6 0-4.6-1.2-4.6-2.7S8.9 3.9 10 4.5c1.1.6 2 2.5 2 4.5zM12 9c2.6 0 4.6-1.2 4.6-2.7S15.1 3.9 14 4.5c-1.1.6-2 2.5-2 4.5z"/>');   // B382T：付款相關底板統一用線條金卡（原本 💳 emoji 在不同字型下一張是彩色、一張是線條）
  /* B386T（CÉON 11/02）：在綠界沒付款就按 ✕／返回 → 回到原本的購買頁（SHOP 裡），不是回到音樂畫面。
     先切到 SHOP、把購買頁打開（資料都還在），再把「還沒收到付款」放在上面。活動資料還沒載到就等一下再開。 */
  function payEnNote() { return sxEN() ? '<p class="tk-pay-en">Next, you’ll pay on ECPay’s secure card page.</p>' : ''; }   // B420T：英文客人先知道下一頁是綠界
  function goShop() { var nb = $(C.merchNavSel); if (nb && !nb.classList.contains("active")) { try { nb.click(); } catch (e) {} } }
  function reopenTicket(evId, tier, tries, mc, mq) {
    var ev = buyEvent(evId) || eventById(evId);
    if (!ev) { if ((tries || 0) < 24) setTimeout(function () { reopenTicket(evId, tier, (tries || 0) + 1, mc, mq); }, 250); return; }
    if (S.layers.indexOf("checkout") >= 0) return;
    var T = (ev.tiers || []).filter(function (t) { return t.key === tier; })[0] || (ev.tiers || [])[0]; if (!T) return;
    var pre = { mb: mc === "b" || mc === "bh" || mc === "s", mh: mc === "h" || mc === "bh" || mc === "s", mq: mq || 1 };   // B386T：加購的周邊也帶回來
    S.buyEv = ev.id; S.buySel = T.key; S.pre = pre; createOrder(ev.id, T.key); S.buy.mb = pre.mb; S.buy.mh = pre.mh; S.buy.mq = pre.mq;
    var lso = lastOrder(ev.id); if (lso && lso.seats && lso.seats.length) { S.buy.seats = lso.seats; S.buy.seatNames = lso.seatNames; S.buy.seatOwn = lso.seats; S.buy.tq = lso.seats.length; }   // 重新付款：剛才選的位子還保留給自己
    if (lso) S.buy.tSeen = S.buy.tOk = true; if (is14(ev)) { if (lso && lso.tq) S.buy.tq = lso.tq; o14Keep(); }   // B437T：同一筆重新付款，上一次已經點開勾選過
    openLayer("checkout"); if (seatEv(ev)) seatCfgLoad(ev);   // B441T：重新付款回到結帳頁，保留分鐘重新問後台
    var sb = sheetEl && sheetEl.classList.contains("show") && sheetEl.parentNode; if (sb) sb.appendChild(sheetEl);   // 「還沒收到付款」要留在購買頁上面
  }
  function coUnbusy(evId) { var pb = $('.tk-layer[data-layer=checkout] [data-act="co-pay"]'); if (pb && pb.classList.contains("pm-busy") && S.buy && S.buy.evId === evId) renderLayer("checkout"); }   // B518T（T3）：上一頁回來時結帳頁原封不動、付款鈕還在轉圈 → 重畫一次讓它可以再按
  function reopenMerch(evId) {
    if (S.layers.indexOf("mxc") >= 0) return;
    var last = mxLast(evId); mOpen(evId);
    if (S.mx && last && last.code) { S.mx.mb = last.code === "b" || last.code === "bh"; S.mx.mh = last.code === "h" || last.code === "bh"; S.mx.only = /^[bh]$/.test(last.code) ? last.code : null; if (last.qty) S.mx.mq = last.qty; mSheet(); }
    var sb = sheetEl && sheetEl.classList.contains("show") && sheetEl.parentNode; if (sb) sb.appendChild(sheetEl);
  }
  function reopenBuy(kind, evId, tier, mc, mq) { goShop(); if (kind === "merch") reopenMerch(evId); else reopenTicket(evId, tier, 0, mc, mq); }
  /* B401T（CÉON 11/03，朋友手機付了卻看到「還沒收到付款」）：綠界把人帶回 App 和通知後台「付了」是兩條路，誰先到不一定，
     後台收到通知後還要出票寄信才記成已付。所以後台第一次說「沒付」先不信：顯示「正在確認付款」，每 2 秒再問，最多等 20 秒；
     確認付了就走成功，等不到才說「還沒收到付款」，並提醒已經付的人不要按「不買了」（會把名額讓出去、變成要退款）。 */
  var CONFIRM_MS = 20000, CONFIRM_STEP = 2000;
  function confirmMs() { return window.__tkConfirmMs > 0 ? window.__tkConfirmMs : CONFIRM_MS; }   // __tkConfirmMs 只給假後台測試縮短等待
  function confirmPaid(o, onPaid, sure) {
    if (!sure && o.kind !== "merch" && !o.sent) {   // B465T：先不出畫面，背景問一次；沒付就直接回結帳頁，付了才走原本的確認
      S.confirming = o; var hadCo = S.layers.indexOf("checkout") >= 0;
      return apiT("/ticket/order", { no: o.no, email: o.email }).then(function (j) { return j && (is14(o.evId) ? j.ok === true && !j.error : j.ok) && j.order ? is14(o.evId) && o.kind === "ticket" ? n14OrderReply(j.order, o) : j.order : null; }).catch(function () { return null; }).then(function (os) {
        if (S.confirming !== o) return;
        if (os && os.paid) { S.confirming = null; return onPaid(os); }
        if (os && os.payFailed) { S.confirming = null; o.failed = true; return unpaidSheet(o); }
        if (os) return backUnpaid(o, function () { confirmPaid(o, onPaid, true); }, hadCo && S.layers.indexOf("checkout") < 0);   /* B550T：跟卡包同一條——人已經自己離開結帳頁就不拉回去 */
        S.confirming = null; confirmPaid(o, onPaid, true);
      });
    }
    S.confirming = o; payCover(true);
    sheet(is14(o.evId) ? p14Chk(o.evId) : '<div class="tk-big"><div class="tk-spin"></div><div class="tk-eyebrow">Checking</div><h3>正在確認付款，請稍等一下。</h3>' + (o.kind === "merch" ? '' : '<div class="tk-hint">我們正在為你準備這次的相遇。</div>') + '<div class="tk-hint">綠界已經付款的話，通常幾秒內就會確認，別關掉這個畫面。</div></div>');
    var rev = sheetRevision, t0 = Date.now();
    (function again() { setTimeout(function () {
      if (sheetRevision !== rev || S.confirming !== o) return;
      apiT("/ticket/order", { no: o.no, email: o.email }).then(function (j) { return j && (is14(o.evId) ? j.ok === true && !j.error : j.ok) && j.order ? is14(o.evId) && o.kind === "ticket" ? n14OrderReply(j.order, o) : j.order : null; }).catch(function () { return null; }).then(function (os) {
        if (sheetRevision !== rev || S.confirming !== o) return;
        if (os && os.paid) { S.confirming = null; return onPaid(os); }
        if (os && os.payFailed) { S.confirming = null; o.failed = true; return unpaidSheet(o); }   // 綠界說失敗：馬上講，不用等 20 秒
        if (o.kind !== "merch" && !(o.sent && Date.now() < Math.max(t0 + 6000, o.sent + 40000))) { o.sent = 0; return backUnpaid(o, function () { confirmPaid(o, onPaid, true); }); }   // B463T：買票沒付就直接回結帳頁，背景再確認。B638T：剛按過「確認付款」、結果不明的，最多多等 40 秒
        if (o.kind === "merch" && Date.now() - t0 >= confirmMs()) { S.confirming = null; o.waited = true; return unpaidSheet(o); }
        again();
      });
    }, CONFIRM_STEP); })();
  }
  /* B463T（CÉON 11/08）：買票從綠界沒付款就回來 → 不卡在「正在確認付款」，直接回到結帳頁（座位、資料都還在），上方寫一句。
     綠界通知有時晚幾秒，背景每 2 秒再問一次、最多 20 秒；真的付了就回到原本的確認流程照常出票 */
  function backUnpaid(o, again, left) {
    S.confirming = null; S.unpaid = null; if (!left) closeSheet(); payCover(false); S.coNote = left ? "" : is14(o.evId) ? o14L("尚未收到付款確認。繼續時會先查上一筆，已付款就直接顯示票券。", "Payment is not confirmed yet. Continue to check the previous order first. If paid, your tickets will open.") : "還沒收到這筆付款，填好的資料都還在。剛剛已經付了的話，請等一下，幾秒內會自動跳到你的票；還沒付，再按一次「前往付款」。";
    var lso = lastOrder(o.evId), keep = !left && !!(lso && lso.seats && lso.seats.length);
    var show = function () { if (S.layers.indexOf("checkout") >= 0 && S.buy && S.buy.evId === o.evId) renderLayer("checkout"); else reopenTicket(o.evId, o.tier, 0, o.mc, o.mq); };
    if (left) { /* B550T：不重開結帳頁；背景確認照跑 */ }
    else if (S.layers[S.layers.length - 1] === "done") {   /* B638T（票務線查到）：「正在確認付款結果」那一頁還蓋在上面時，下面的提示看不到、也沒有路再付 → 先收掉那一頁 */
      S.done = null; if (S.layers.indexOf("checkout") >= 0) { show(); back(true); } else { var cn = S.coNote; landOn(function () { S.coNote = cn; show(); }); }
    } else show();
    if (window.__skySplashGo) window.__skySplashGo();   // B469T：回到結帳頁就收開場畫面
    if (keep) setTimeout(function () { seatSync(o.evId); seatKeep(o.evId); }, 0);
    var t0 = Date.now(), tok = S.backTok = {};
    (function bg() { setTimeout(function () {
      if (S.backTok !== tok) return;
      if (Date.now() - t0 > confirmMs() && is14(o.evId)) { S.backTok = null; try { localStorage.removeItem("tk:paying"); } catch (e) {} return; }   /* B638T：2/14 那句說明留著，到他按下一步才收 */
      if (Date.now() - t0 > confirmMs()) { S.backTok = null; S.coNote = ""; var bn = $('.tk-layer[data-layer=checkout] .cx9-backnote'); if (bn) bn.remove(); try { localStorage.removeItem("tk:paying"); } catch (e) {} return; }
      apiT("/ticket/order", { no: o.no, email: o.email }).then(function (j) { if (S.backTok !== tok) return; if (j && j.ok && j.order && j.order.paid) { S.backTok = null; again(); } else bg(); }, bg);
    }, CONFIRM_STEP); })();
  }
  function unpaidSheet(o) {
    S.unpaid = o; reopenBuy(o.kind, o.evId, o.tier, o.mc, o.mq); payCover(false);
    var hint = o.waited ? '如果你已經付款，請先不要重複購買，可稍後到「我的票」查詢，也請不要按「不買了」。確定還沒付款，再按「重新付款」回到結帳頁，資料都還在。' : '這筆還沒付款，也不會扣款。要繼續買，按「重新付款」回到結帳頁，資料都還在。';
    sheet('<div class="tk-big"><div class="ic">' + IC_CARD + '</div><div class="tk-eyebrow">' + (o.failed ? 'Payment failed' : 'Still checking') + '</div><h3>' + (o.failed ? (is14(o.evId) ? o14L("這次沒有付成功，也沒有扣款。", "This payment did not go through. You were not charged.") : '沒關係，我們再試一次。') : '我們還在確認這筆付款。') + '</h3>' + unpaidLine(o) + '<div class="tk-hint">' + (o.failed ? (is14(o.evId) ? o14L("可以換一張卡再付一次，資料都還在。", "You can try another card. Your details are still here.") : '付款尚未完成，請確認後重新付款。這筆不會出票，資料都還在，之前買好的票不受影響。') : hint) + '</div>' + holdHTML(o.startMs) + '</div>' +
      '<button class="tk-btn p" data-sact="unpaid-retry">重新付款</button><button class="tk-btn g" data-sact="unpaid-cancel">不買了，回上一頁</button>'); if (is14(o.evId)) { o14Css(); o14Light(); }
    if (o.kind === "merch" && !mInfo(o.evId) && !(Number(o.amt) > 0)) { S.mmTried[o.evId] = 0; mEnsure(o.evId, function () { S.layers.forEach(renderLayer); if (S.unpaid === o) unpaidSheet(o); }); }   // B381T：周邊資料還沒到就先抓，抓到再把金額補上
  }
  function unpaidRelease(o, keepHold) {   // 把保留的名額讓出來，清掉本機記的這筆；選位重新付款時先不放，下一筆建單時後台才換掉，中間別人買不走
    if (o && o.no && o.email && !C.demo && !keepHold) api("/ticket/order/cancel", { no: o.no, email: o.email }).catch(function () {});
    try { localStorage.removeItem("tk:paying"); localStorage.removeItem("tk:lastorder"); } catch (e) {}
    ["sessionStorage", "localStorage"].forEach(function (nm) { try { window[nm].removeItem("tk225:m"); } catch (e) {} });
  }
  function unpaidRetry(o) {
    var lso = lastOrder(o.evId), keep = o.kind !== "merch" && !!(lso && lso.seats && lso.seats.length);
    unpaidRelease(o, keep || o.kind !== "merch" && is14(o.evId)); closeSheet(); S.unpaid = null;   /* B638T：2/14 按「重新付款」以前會先把名額放掉，最後一張會被別人買走；現在留著，下一次付款時後台自己換掉上一筆 */
    if (keep) setTimeout(function () { seatSync(o.evId); seatKeep(o.evId); }, 0);
    if (o.kind === "merch") { var last = mxLast(o.evId); S.mx = null; mOpen(o.evId); if (S.mx && last && last.code) { S.mx.mb = last.code === "b" || last.code === "bh"; S.mx.mh = last.code === "h" || last.code === "bh"; S.mx.only = /^[bh]$/.test(last.code) ? last.code : null; mSheet(); } return; }
    if (S.layers.indexOf("checkout") >= 0 && S.buy && S.buy.evId === o.evId) { renderLayer("checkout"); if (is14(o.evId)) p14Again(); return; }   // B386T：購買頁已經在下面（含加購的周邊），直接回到它
    reopenTicket(o.evId, o.tier, 0, o.mc, o.mq); if (is14(o.evId)) p14Again();
  }
  function p14Again(n) { setTimeout(function () { if (!S.session || o14Busy() || n > 24) return; if (!o14On() || S.layers[S.layers.length - 1] !== "checkout" || S.buy.n14Checking || n14BuyBlock()) return p14Again((n || 0) + 1); if (S.buy.tOk) startPayment(); }, n ? 250 : 600); }   /* B638T：按「重新付款」就直接接著付，不用再按一次「保留並填卡」；資料、同意有缺就停在結帳頁 */

  function mxLast(evId) { try { var l = JSON.parse(localStorage.getItem("tk:mxlast") || "null"); return l && l.evId === evId && Date.now() - (l.at || 0) < 6 * 3600e3 ? l : null; } catch (e) { return null; } }
  /* ===== B385T（CÉON 11/02 看過動效示意頁後同意）：購買按鈕動效 =====
     ① 前往付款：金色長條縮成圓形轉圈 → 成功出現 ✓ 再跳綠界；失敗彈回長條、左右晃一下。轉圈時不能再按。
     ② 轉讓票：按住 1 秒、金色填滿才送出，放手就退回。
     ③ 購買成功：✓ 彈出，金色細光點往外散 0.6 秒。
     ④ 選擇圓點：被選到時輕輕彈一下。手機設定「減少動態效果」時全部不動。 */
  var REDUCED = (function () { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } })();
  var PM_IN = '<span class="pm-spin" aria-hidden="true"></span><svg class="pm-ck" viewBox="0 0 26 26" aria-hidden="true"><path d="M6 13.5l4.5 4.5L20 8.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* B396T（CÉON 11/02：「改成一直顯示變薄」）：四個購買頁（卡包商品 cxd、卡包結帳 cxc、生日周邊 mxc、購票結帳 checkout）底部付款列一直顯示，
     只留按鈕（提示搬到合計下面）。B394T 的「往下讀收起、往回出現」拿掉。只保留一件事：打字時（鍵盤開著）收起，不然會蓋住正在輸入的欄位。
     鍵盤判斷：visualViewport 實際變矮（> KB px）＋焦點在輸入欄。觸控裝置點文字欄位先收起（免得鍵盤升起時列閃一下），PROBE ms 內可視區沒變矮
     （硬體鍵盤）就放回；鍵盤收起、可視區回到原高並穩定 SETTLE ms 才放回，焦點還在 input 也放回。鍵盤開著時外層補「鍵盤高＋24」底部留白，
     最後的欄位才捲得到鍵盤上面。付款中、失敗彈回、列內有鍵盤焦點一定顯示（CSS）。狀態存在 WeakMap；監聽只掛一次。 */
  var FT = (function () {
    var KB = 120, KB_OFF = 80, PROBE = 650, SETTLE = 160;
    var FOOT = ".cx9-foot,.tkb-foot,.o14 footer", st = new WeakMap();
    var coarse = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
    function S(L) { var s = st.get(L); if (!s) { s = { probe: 0, settle: 0, probing: false }; st.set(L, s); } return s; }
    function layerOf(t) { var L = t && t.closest && t.closest(".tk-layer"); return L && L.querySelector(FOOT) ? L : null; }
    function textish(t) { return !!(t && (t.isContentEditable || t.tagName === "TEXTAREA" || (t.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset|range|color|file|image|hidden)$/i.test(t.type || "")))); }
    function editable(t) { return !!(t && (textish(t) || t.tagName === "SELECT")); }
    function typingIn(L) { var a = document.activeElement; return !!(a && L.contains(a) && editable(a)); }
    var H0 = 0; window.addEventListener("orientationchange", function () { H0 = 0; });
    function kh() { var v = window.visualViewport; return v ? Math.max(0, Math.max(H0, window.innerHeight) - v.height) : 0; }
    function measure(L) { var f = L.querySelector(FOOT), fh = f && f.offsetHeight; if (fh && L.__ftH !== fh) { L.__ftH = fh; L.style.setProperty("--ft-h", fh + "px"); } }   // 給 scroll-padding 用：錯誤定位不會停在列後面
    document.addEventListener("scroll", function (e) { var L = e.target; if (L && L.classList && L.classList.contains("tk-layer") && !L.__ftRaf && L.querySelector(FOOT)) L.__ftRaf = requestAnimationFrame(function () { L.__ftRaf = 0; measure(L); }); }, { capture: true, passive: true });
    function kbOn(L, h) { if (!L.classList.contains("ft-kb")) L.classList.add("ft-kb"); if (h > KB && /^(cxd|cxc)$/.test(L.getAttribute("data-layer") || "")) L.style.paddingBottom = (h + 24) + "px"; }   // B398T：鍵盤留白只留在卡包兩頁（B279T 原本就有）；周邊、購票打字中改版面會讓 iOS 游標掉到框外
    /* B398T（CÉON 11/03：「填表時藍色游標會掉到框的下面」）：iOS 在 fixed 捲動層裡，鍵盤升起、欄位被捲到中間（scrollIntoView）之後，
       游標常常停在舊位置。鍵盤穩定、欄位捲完之後把外層捲 1px 再捲回來，逼 iOS 重算游標位置（看不出來，不會改到內容）。 */
    function caret(L) { var a = document.activeElement; if (!a || !L.contains(a) || !textish(a)) return; L = a.closest(".o14-sc") || L; var y = L.scrollTop; L.scrollTop = y + 1; requestAnimationFrame(function () { L.scrollTop = y; }); }
    function kbOff(L) { var s = S(L); clearTimeout(s.probe); clearTimeout(s.settle); s.probing = false; if (!L.classList.contains("ft-kb")) return; L.classList.remove("ft-kb"); L.style.paddingBottom = ""; }
    function vvCheck() {
      var h = kh(); [].forEach.call(document.querySelectorAll(".tk-layer.ft-kb, .tk-layer.in"), function (L) {
        if (!L.querySelector(FOOT)) return; var s = S(L);
        if (typingIn(L) && h > KB) { clearTimeout(s.settle); kbOn(L, h); clearTimeout(s.car); s.car = setTimeout(function () { caret(L); }, 250); return; }   // 鍵盤高度穩定 250ms 後修游標
        if (!L.classList.contains("ft-kb") || s.probing) return;   // 剛聚焦、鍵盤還在升起：先不放回
        if (h <= KB_OFF) { clearTimeout(s.settle); s.settle = setTimeout(function () { if (kh() <= KB_OFF) kbOff(L); }, SETTLE); }   // 可視區回到原高並穩定才放回
      });
    }
    if (window.visualViewport) { var vvR = 0; visualViewport.addEventListener("resize", function () { cancelAnimationFrame(vvR); vvR = requestAnimationFrame(vvCheck); }); }
    document.addEventListener("focusin", function (e) {
      var t = e.target, L = layerOf(t); if (!L || !editable(t)) return; var s = S(L); measure(L); H0 = t.closest(".o14") ? Math.max(H0, window.innerHeight) : 0;
      clearTimeout(s.car2); s.car2 = setTimeout(function () { caret(L); }, 750);   // 周邊／卡包聚焦後 320ms 會平滑捲到中間，捲完再修一次游標
      if (kh() > KB) { kbOn(L, kh()); return; }   // 鍵盤已開著（換欄位）
      if (!textish(t) || !coarse) return;   // select、桌機：等可視區真的變矮才藏
      kbOn(L, 0); s.probing = true; clearTimeout(s.probe);
      s.probe = setTimeout(function () { s.probing = false; if (!window.visualViewport || kh() <= KB_OFF) kbOff(L); }, PROBE);   // 硬體鍵盤／沒有虛擬鍵盤：放回來
    });
    document.addEventListener("focusout", function (e) {
      var L = layerOf(e.target); if (!L) return;
      setTimeout(function () { if (typingIn(L)) return; if (!window.visualViewport || kh() <= KB_OFF) kbOff(L); else { var s = S(L); clearTimeout(s.settle); s.settle = setTimeout(function () { if (!typingIn(L)) kbOff(L); }, 1200); } }, 80);   // 鍵盤收合動畫中：等 resize，最多 1.2 秒保底
    });
    return { measure: measure };
  })();
  function pmBusy(btn) {   // 不會重畫的按鈕（買票結帳）用：直接把按鈕變成轉圈
    if (!btn || btn.classList.contains("pm-busy")) return; if (btn.classList.contains("o14-pay")) o14Hint(o14L("正在幫你保留名額，請不要關掉", "Holding your place. Please keep this open"));
    btn.__pm = btn.innerHTML; btn.innerHTML = '<span class="pm-t">' + btn.__pm + '</span>' + PM_IN;
    btn.classList.remove("pm-back", "pm-done"); btn.classList.add("pm", "pm-busy", "pm-in"); btn.disabled = true; btn.setAttribute("aria-busy", "true"); hap(8);
  }
  function pmDone(btn, then) {   // 成功：圓裡出現 ✓，0.38 秒後才跳走
    if (btn) { btn.classList.add("pm-done"); hap([12, 40, 12]); }
    setTimeout(function () { if (then) then(); }, btn && !REDUCED ? 380 : 0);
  }
  function pmGo(btn, then) {   // B397T（CÉON 11/02：「轉完圈應該直接跳，不要卡在 ✓ 畫面」）：要跳去綠界的，不畫 ✓、不等 0.38 秒，拿到付款表單馬上送出；
    if (btn) { btn.classList.add("pm-go"); hap(8); }   // 等綠界回應（手機上 1–4 秒）這段時間按鈕繼續轉圈，不會停在一個看起來像「完成」的 ✓。✓ 只留給不離開 App 的流程。
    if (then) then();
  }
  function pmFail(btn) {   // 失敗：彈回原本的長條並晃一下，按鈕可以再按
    if (!btn) return;
    btn.classList.remove("pm-busy", "pm-in", "pm-done", "pm-go"); btn.removeAttribute("aria-busy");
    if (btn.__pm != null) btn.innerHTML = btn.__pm;
    btn.disabled = false; btn.classList.add("pm", "pm-back"); hap([30, 30, 30]);
    setTimeout(function () { btn.classList.remove("pm-back"); }, 900);
  }
  function pmCls(busy, busyAt, failAt) { return busy ? " pm pm-busy" + (Date.now() - (busyAt || 0) < 300 ? " pm-in" : "") : (Date.now() - (failAt || 0) < 600 ? " pm pm-back" : ""); }   // 會重畫的按鈕（周邊頁、卡包結帳）用
  function pmInner(busy, txt) { return busy ? '<span class="pm-t">' + esc(txt) + '</span>' + PM_IN : esc(txt); }
  function goldSpark(host, n, dist) {   // ③ 金色細光點，從 host 中心往外
    if (REDUCED || !host || !host.animate) return;
    for (var i = 0; i < n; i++) {
      var s2 = document.createElement("i"), a = Math.PI * 2 * i / n + (Math.random() - .5) * .5, d = dist * (.7 + Math.random() * .5), deg = a * 57.3 + 90;
      s2.className = "tk-spark" + (i % 3 === 0 ? " ln" : ""); host.appendChild(s2);
      var an = s2.animate([{ opacity: 0, transform: "translate(0,0) rotate(" + deg + "deg) scale(.6)" }, { opacity: 1, offset: .2 }, { opacity: 0, transform: "translate(" + (Math.cos(a) * d).toFixed(1) + "px," + (Math.sin(a) * d).toFixed(1) + "px) rotate(" + deg + "deg) scale(1)" }],
        { duration: 600 + Math.random() * 150, easing: "cubic-bezier(.2,.7,.3,1)", delay: 180 });
      an.onfinish = (function (el) { return function () { el.remove(); }; })(s2);
    }
  }
  function dotPop(el) { if (!el || REDUCED) return; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }   // ④
  function holdBind(btn, ms, onDone) {   // ② 按住 ms 毫秒才執行
    if (!btn) return;
    var fill = btn.querySelector(".hf"), txt = btn.querySelector(".ht"), txt2 = btn.querySelector(".ht2"), hint = document.getElementById("tk-hold-hint"), t0 = 0, raf = 0, cur = 0, done = false;
    var set = function (v) { cur = v; if (fill) fill.style.clipPath = "inset(0 " + ((1 - v) * 100).toFixed(2) + "% 0 0)"; };   // 金色填到哪裡，那裡的字才變深色
    var step = function (now) {
      var v = Math.min(1, (now - t0) / ms); set(v);
      if (v >= 1) { done = true; btn.classList.remove("filling"); btn.classList.add("sent"); if (txt) txt.textContent = "✓ 產生中…"; if (txt2) txt2.textContent = "✓ 產生中…"; hap([15, 50, 25]); setTimeout(onDone, REDUCED ? 0 : 350); return; }
      raf = requestAnimationFrame(step);
    };
    var down = function (e) { if (done) return; if (e.cancelable) e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (x) {} btn.classList.add("filling"); if (hint) hint.textContent = "繼續按住…"; t0 = performance.now() - cur * ms; hap(6); raf = requestAnimationFrame(step); };
    var up = function () {
      if (done || !btn.classList.contains("filling")) return;
      cancelAnimationFrame(raf); btn.classList.remove("filling");
      var from = cur, st = performance.now();
      (function back(now) { var v = Math.max(0, from - (now - st) / 250 * from); set(v); if (v > 0) requestAnimationFrame(back); })(st);
      if (hint) hint.textContent = "要按住到金色填滿才會送出";
    };
    btn.addEventListener("pointerdown", down);
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { btn.addEventListener(ev, up); });
    btn.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    btn.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); });
    btn.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") up(); });
  }
  /* B378T：名額保留倒數（3 分鐘，從建立訂單算起）。回來還沒付款時顯示「名額保留中 m:ss」，每秒更新；到 0 改成「保留已過期」 */
  var HOLD_MS = 10 * 60e3;   // 選位票的保留分鐘看訂單當下記的 hold（B441T）
  function lateTx() { var l = lastOrder(); return l && l.seats ? "付款超過保留時間，已沒有空位可以改派" : "付款超過 10 分鐘，名額已讓給下一位"; }
  function holdHTML(startMs) {
    var id = "tk-hold-cd-" + Math.floor(Math.random() * 1e6);
    setTimeout(function tickCd() {
      var el = document.getElementById(id); if (!el) return;
      var lhs = lastOrder(), sh = !!(lhs && lhs.seats); if (sh && !lhs.hold) { el.textContent = "座位保留中，超過時間要重新選位"; return; }
      var left = Math.max(0, (sh ? lhs.hold * 60e3 : HOLD_MS) - (Date.now() - startMs)), m = Math.floor(left / 60000), sec = Math.floor(left % 60000 / 1000);
      var en = sxEN(), mm = m + ':' + (sec < 10 ? "0" : "") + sec;
      el.innerHTML = left > 0 ? (en ? (sh ? 'Your seats are held for <b>' + mm + '</b> — after that they go back on sale' : 'Your spot is held for <b>' + mm + '</b> — after that it goes to the next person') : (sh ? '座位保留中 <b>' + mm + '</b>，超過時間會開放給其他人' : '名額保留中 <b>' + mm + '</b>，超過時間會讓給下一位')) : (en ? 'The hold has expired. If you have not paid, please buy again.' : '保留時間已過。還沒付款的話，請重新購買一次。');
      el.classList.toggle("over", left <= 0); el.classList.toggle("soon", left > 0 && left <= 120e3);   // 剩 2 分鐘變色提醒
      if (left > 0) setTimeout(tickCd, 1000);
    }, 0);
    return '<div class="tk-hold-cd" id="' + id + '"></div>';
  }
  function mRecover() {
    sheet('<div class="tk-big tkm-flow"><h3>查看周邊訂單</h3><div class="tk-hint">使用購買時的 Email 查看訂單；若已付款，請勿重複購買。</div></div><button class="tk-btn p" data-sact="m-orders">查看我的訂單</button><button class="tk-btn g" data-sact="close">關閉</button>');
  }
  /* ---- 購票須知：周邊與海外寄送 ---- */
  function mTwFee(mi) { var z = mi && mi.ship && mi.ship.zones && mi.ship.zones.tw; return z ? Number(z.b || 0) : 0; }   /* B565T：A3 海報組寄台灣的運費（後台給的） */
  function mTermsHTML(ev) {
    var mi = mInfo(ev.id); if (!mi) return "";
    var I = mi.m.items, li = function (a) { return '<li>' + a + '</li>'; };
    if (sxEN()) {   /* B495T（CÉON 11/11）：英文 App 的周邊與海外寄送須知整段英文（原本只有部分句子有英文） */
      return '<div class="pt">Birthday merch (pre-order)</div><ul>' +
        ["b", "h", "s"].filter(function (k) { return I[k]; }).map(function (k) { return li('<b>' + esc(sxTr(I[k].name)) + '</b> (' + nt(I[k].price) + ', limited to ' + esc(I[k].cap) + " sets" /* B563T */ + '): ' + esc(sxTr(I[k].perk))); }).join("") +
        li((mCut(mi) ? 'Pre-order until ' + esc(mCut(mi)) + ' 23:59; production starts after that. ' : '') + 'Images are illustrative. The actual product may vary.') +
        (mi.m.perPerson ? li('Limit 1 per person for each item.') : '') + (I.s ? li('Buying both items applies the ' + esc(sxTr(mNm(I.s, 's'))) + ' price automatically; once it sells out, single-item prices apply.') : '') +
        li('Event pickup: on the day, show your ticket QR at the long table beside Hall A (8F) to pick up.') /* B563T */ +
        li('Refunds: under Taiwan’s Consumer Protection Act, you can cancel by email for a full refund any time before you receive the item. Within 7 days of receiving it (for event pickup, from the event day) you can return it for a refund; the organizer pays return shipping.') + li('For refunds, please email heartbeats0693@gmail.com. Include your purchase email.') + '</ul>' + /* B565T */
        (mi.m.shipOn ? '<div class="pt">Shipping</div><ul>' + li('The A3 poster set can be shipped within Taiwan' + (mTwFee(mi) ? ' (shipping ' + nt(mTwFee(mi)) + ')' : '') + ' or overseas. The A3 poster set + No. 6 card ships only to addresses outside Taiwan.') + li('Overseas, we ship to 37 countries / regions, including Japan, Korea, Hong Kong, Macau, mainland China, Southeast Asia, Europe, the Americas, Australia and New Zealand. Shipping depends on the destination.') +
          li('Sent by Chunghwa Post ePacket after the event, with a tracking number.') + li('If it has not arrived 45 days after shipping, or tracking shows it lost, we resend once for free. If the address was wrong or the parcel was refused and returned, you pay the resend shipping. No resend once tracking shows it was delivered.') + li('Customs duties and import taxes are paid by the recipient.') + '</ul>' : '');
    }
    return '<div class="pt">生日限定周邊（預購）</div><ul>' +
      ["b", "h", "s"].filter(function (k) { return I[k]; }).map(function (k) { return li('<b>' + esc(I[k].name) + '</b>（' + nt(I[k].price) + '，限量 ' + esc(I[k].cap) + " 組" /* B563T（CÉON 11/14）：單位一律寫「組」 */ + '）：' + esc(I[k].perk)); }).join("") +
      li((mCut(mi) ? '預購至 ' + esc(mCut(mi)) + ' 23:59，截止後開始製作；' : '') + '商品圖為示意圖，實際商品以實物為準。') +
      (mi.m.perPerson ? li('每人各限購 1 份。') : '') + (I.s ? li('同時購買兩件自動套用' + esc(mNm(I.s, 's')) + '價，售完後以單品價計算。') : '') +
      li('現場領取：生日會當天，到8F A 廳旁長桌出示票券 QR 領取。') /* B563T */ +
      li('退款：依消費者保護法，收到商品前可隨時來信取消並全額退款；收到商品後 7 日內（現場領取以活動當天起算）可申請退貨退款，退貨運費由主辦單位負擔。') + li(REFUND_TX) + li('信裡請註明購買 Email。') + '</ul>' + /* B565T */
      (mi.m.shipOn ? '<div class="pt">寄送</div><ul>' + li('A3 海報組可以寄送台灣' + (mTwFee(mi) ? '（運費 ' + nt(mTwFee(mi)) + '）' : '') + '或海外；A3 海報組＋6 號小卡只寄送台灣以外的地址。') + li('海外可寄送日本、韓國、港澳、中國大陸、東南亞、歐美、澳紐等 37 個國家／地區，運費依地區計算。') +   /* B565T（CÉON 11/14）：海報組也能寄台灣；只限海外的是 6 號小卡組合 */
        li('採中華郵政 e 小包，活動後陸續寄出並提供追蹤號碼。') + li('寄出後超過 45 天仍未送達或物流顯示遺失，免費重寄一次；地址填寫錯誤或拒收退回需自付重寄運費；物流顯示已投遞恕不補寄。') + li('關稅與進口稅由收件人負擔。') + '</ul>' : '');
  }
  CSS += '.tk-layer:has([data-merch-wallet]) .tk-empty,.tk-layer:has([data-merch-wallet]) .tk-login-hint{font-size:16px;line-height:1.6}.tk-layer:has([data-merch-wallet]) .tk-login-sum{font-size:18px;line-height:1.5}.tk-layer:has([data-merch-wallet]) .tk-login-sum b{display:block;font-size:16px}.tk-layer:has([data-merch-wallet]) .tk-btn{font-size:18px;min-height:52px}';
  CSS += '.tk-box:has(.tkm-flow) .tk-btn{font-size:18px;min-height:52px}.tkm-flow h3{font-size:26px;line-height:1.4}.tkm-flow .tk-hint{font-size:18px;line-height:1.6}.tkm-confirm-art{display:block;width:140px;max-width:55%;aspect-ratio:1;object-fit:cover;margin:16px auto;border-radius:14px}.tkm-paid .ic{display:none}';
  /* ---- demo（?tkdemo=1；加 &tkppt=1 看 PPT 版單一票價） ---- */
  function dT() {   // demo 預先擁有的票：tkppt=1 時跟著 PPT 版變入場票
    return /[?&]tkppt=1/.test(location.search)
      ? { tier: "ga", name: "入場票", perks: ["完整生日活動入場・發餐", "第一支 MV 首播・嘉賓演出", "生日牆全體合照・全場大合照", "散場擊掌送客", "現場抽獎資格（5 位：手鍊／帽T）"] }
      : { tier: "vip", name: "前區", perks: ["特卡 2 張", "散場和成晞擊掌", "全場大合照"] };   // B369T：跟現在的生日會一樣
  }
  var DMO = [], DMCFG = null;
  function demoPPT(ev) {
    if (/[?&]tkppt=1/.test(location.search) && ev[0] && ev[0].tiers && ev[0].tiers.length > 1) {
      ev[0].tiers = [{ key: "ga", name: "入場票", price: 980, cap: 181, sold: 81, left: 100, numFrom: 1, numTo: 181, perks: ["完整生日活動入場・發餐", "第一支 MV 首播・嘉賓演出", "生日牆全體合照・全場大合照", "散場擊掌送客", "現場抽獎資格（5 位：手鍊／帽T）"], productKey: "meet-20261227-ga", onSale: true }];
      ev[0].photoPrice = 0; ev[0].photoOnSale = false;
    }
    return ev;
  }
  function demoCfg() {
    if (!DMCFG) DMCFG = {"open": true, "onSale": true, "cutoff": null, "perPerson": 0, "setSave": 0, "shipOn": true, "items": {"b": {"name": "A3 海報組（一組 4 張）", "short": "A3 海報組", "price": 880, "cap": 100, "left": 97, "perk": "活動當天現場領取", "img": "shop-assets/merch-1227/a3-poster-set.jpg"}, "h": {"name": "A3 海報組＋6號小卡組合", "short": "A3 海報組＋6號小卡", "price": 1280, "cap": 30, "left": 27, "perk": "海外無法到場也可寄送", "img": "shop-assets/merch-1227/a3-set-no6-card.jpg"}}};   /* B369T：示範周邊＝你上傳的 A3 海報組／組合（跟測試後台一樣） */
    return DMCFG;
  }
  var DSHIP = {"zones": {"tw": {"label": "台灣", "b": 250, "h": 250, "s": 250, "bh": 250}, "asia": {"label": "亞洲", "b": 250, "h": 250, "s": 250, "bh": 250}, "cn": {"label": "中國大陸", "b": 250, "h": 250, "s": 250, "bh": 250}, "eu": {"label": "歐洲", "b": 500, "h": 500, "s": 500, "bh": 500}, "oc": {"label": "大洋洲", "b": 500, "h": 500, "s": 500, "bh": 500}, "am": {"label": "加拿大・中南美・非洲", "b": 500, "h": 500, "s": 500, "bh": 500}, "us": {"label": "美國", "b": 500, "h": 500, "s": 500, "bh": 500}}, "countries": [["TW", "台灣", "tw"], ["JP", "日本", "asia"], ["KR", "韓國", "asia"], ["HK", "香港", "asia"], ["MO", "澳門", "asia"], ["CN", "中國大陸", "cn"], ["SG", "新加坡", "asia"], ["MY", "馬來西亞", "asia"], ["TH", "泰國", "asia"], ["PH", "菲律賓", "asia"], ["VN", "越南", "asia"], ["ID", "印尼", "asia"], ["US", "美國", "us"], ["CA", "加拿大", "am"], ["MX", "墨西哥", "am"], ["BR", "巴西", "am"], ["AR", "阿根廷", "am"], ["CL", "智利", "am"], ["ZA", "南非", "am"], ["GB", "英國", "eu"], ["FR", "法國", "eu"], ["DE", "德國", "eu"], ["IT", "義大利", "eu"], ["ES", "西班牙", "eu"], ["NL", "荷蘭", "eu"], ["BE", "比利時", "eu"], ["CH", "瑞士", "eu"], ["AT", "奧地利", "eu"], ["SE", "瑞典", "eu"], ["NO", "挪威", "eu"], ["DK", "丹麥", "eu"], ["FI", "芬蘭", "eu"], ["IE", "愛爾蘭", "eu"], ["PT", "葡萄牙", "eu"], ["PL", "波蘭", "eu"], ["CZ", "捷克", "eu"], ["AU", "澳洲", "oc"], ["NZ", "紐西蘭", "oc"]]};   /* B369T：運費、國家跟測試後台一樣 */
  function demoMerch(p, b) {
    if (p.indexOf("/ticket/merch?") === 0) return /meet-20261227/.test(p) ? { ok: true, v: "m2", eventId: "meet-20261227", merch: demoCfg(), ship: DSHIP } : { ok: true, merch: null };
    if (p === "/ticket/merch/mine") { var me = S.email || "you@demo"; return { ok: true, orders: DMO.filter(function (o) { return o.email === me; }) }; }
    if (p === "/ticket/merch/draft") {
      var r = mResolve({ m: demoCfg() }, b.code); if (!r) return { ok: false, message: "unknown product" };
      var c = b.ship && DSHIP.countries.filter(function (x) { return x[0] === b.ship.country; })[0], fee = b.mode === "ship" && c ? DSHIP.zones[c[2]][r.code] : 0;
      if (b.mode === "ship" && !c) return { ok: false, message: "這個國家／地區目前無法寄送" };
      return { ok: true, draftId: "DEMODRAFT001", productKey: "mx-DEMODRAFT001", code: r.code, label: r.label, price: r.price, fee: fee, total: r.price + fee };
    }
    return { ok: false, error: "not_found" };
  }
  function demoBuyMerch(email, evId, code, mode, ship, qty) {   // B383T：示範訂單也記數量與領取人／收件人（跟正式後台 mine 回的一樣），訂單卡才有得寫
    var cfg = demoCfg(), r = mResolve({ m: cfg }, code); if (!r) return; qty = Number(qty) || 1;
    var items = {}; if (r.code === "bh") { items.b = 1; items.h = 1; } else items[r.code] = 1;
    for (var k in items) if (cfg.items[k]) cfg.items[k].left = Math.max(0, cfg.items[k].left - qty);
    DMO.push({ tradeNo: "DEMO" + (DMO.length + 1), eventId: evId, email: email, code: r.code, items: items, qty: qty, mprice: r.price * qty, fee: 0, amount: r.price * qty, mode: mode || "pickup", ship: ship || null, paidAt: new Date().toISOString(), shipped: null });
  }
  (function () { if (document.getElementById("tkm-style")) return; var st = document.createElement("style"); st.id = "tkm-style"; st.textContent =
    ".tkm-row .tkm-im{flex:0 0 52px;width:52px;height:52px;border-radius:10px;object-fit:cover}" +
    ".tkb-addon.tkm-row.on{border-color:var(--g2,#f1ddb0);background:#1a160f}.tkb-addon.tkm-row.on .bx{background:var(--g2,#f1ddb0);border-color:var(--g2,#f1ddb0)}" +
    ".tkb-addon.tkm-row.off{opacity:.45;cursor:default}" +
    ".tkm-set{margin:-4px 0 14px;padding:10px 12px;border-radius:12px;background:#f1ddb014;color:#f1ddb0;font-size:13px;line-height:1.5}.tkm-set.dim{background:#ffffff0d;color:#b9aea1}" +
    ".tkm-hint{margin:-4px 0 14px;font-size:12px;line-height:1.6;color:#9c9589}" +
    ".tkm-cut{font-size:12px;font-weight:400;color:#9c9589;margin-left:6px}" +
    ".tkm-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 10px}" +
    ".tkm-card{background:#121011;border:1px solid #ffffff1a;border-radius:14px;overflow:hidden;display:flex;flex-direction:column}" +
    ".tkm-card img{width:100%;aspect-ratio:1/1;object-fit:cover;display:block}" +
    ".tkm-card .c{padding:8px 9px 10px;display:flex;flex-direction:column;gap:3px;flex:1}" +
    ".tkm-card b{font-size:12.5px;line-height:1.35;color:#f3eee6}.tkm-card span{font-size:11px;line-height:1.45;color:#b9aea1;flex:1}" +
    ".tkm-card em{font-style:normal;font-size:14px;font-weight:600;color:var(--g2,#f1ddb0)}.tkm-card i{font-style:normal;font-size:11px;color:#9c9589}" +
    ".tkm-note{font-size:12px;line-height:1.6;color:#9c9589;margin:0 0 10px}.tkm-open{margin-bottom:18px}" +
    ".tkm-seg{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}" +
    ".tkm-seg button{background:#121011;border:1.5px solid #ffffff1a;border-radius:14px;padding:11px 10px;color:#f3eee6;font:600 15px/1.3 inherit;text-align:left}" +
    ".tkm-seg button small{display:block;font-weight:400;font-size:12px;color:#9c9589;margin-top:3px}" +
    ".tkm-seg button.on{border-color:var(--g2,#f1ddb0);background:#1a160f}.tkm-seg button:disabled{opacity:.4}" +
    ".tkm-sh select.tk-in{appearance:auto}.tkm-sh .tk-in{margin-bottom:8px}" +
    ".tkm-sum{display:grid;grid-template-columns:1fr auto;gap:6px 12px;margin:12px 0 4px;font-size:14px;color:#b9aea1}.tkm-sum b{color:#f3eee6;font-weight:600;text-align:right}" +
    ".tkm-ok{margin-top:10px}" +
    "html body .tk-layer[data-layer=wallet]{background:#080808!important}" +
    ".tkw-empty{margin:22px 0 16px;padding:34px 22px 22px;border:1px solid rgba(229,190,125,.14);border-radius:18px;background:#121011;text-align:center}" +
    ".tkw-empty .ic{width:56px;height:56px;margin:0 auto 16px;border-radius:16px;display:flex;align-items:center;justify-content:center;background:rgba(229,190,125,.08);color:#e5be7d}.tkw-empty .ic .bi{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round}" +
    ".tkw-empty b{display:block;font-size:19px;color:#f3eee6;font-weight:600}.tkw-empty p{margin:8px 0 20px;font-size:14px;line-height:1.7;color:#a39a91}" +
    ".tkm-bdg{display:inline-block;margin-left:6px;padding:2px 7px;border-radius:99px;background:var(--g2,#f1ddb0);color:#1a1409;font-style:normal;font-size:11px;font-weight:700;vertical-align:2px}" +
    ".tkc-ev{margin:2px 0 20px}.tkc-ev b{display:block;font-size:19px;color:#f3eee6;font-weight:600}.tkc-ev span{display:block;margin-top:4px;font-size:13px;color:#b9aea1}" +
    ".tkc-sum{margin:0 0 16px;padding:14px;border:1px solid #ffffff1a;border-radius:16px;background:#121011;font-size:15px}.tkc-sum small{display:block;margin-top:2px;font-size:12px;color:#9c9589}" +
    "#tkm-pre{margin-top:24px}.tkc-note .bi{align-self:flex-start;margin-top:3px}.tkc-note{align-items:flex-start}.tkc-note>div{flex:1}.tkc-note b{color:#f3eee6}.tkc-note ul{margin:6px 0 6px;padding-left:18px;font-size:13px;line-height:1.75;color:#b9aea1}";
    document.head.appendChild(st); })();
  /* ===== B225T 結束 ===== */

  /* ---------- 購買成功頁 ---------- */
  function c128svg(txt) {
    var vals = [104], i, sum = 104;
    for (i = 0; i < txt.length; i++) { var v = txt.charCodeAt(i) - 32; if (v < 0 || v > 94) v = 0; vals.push(v); sum += v * (i + 1); }
    vals.push(sum % 103);
    var bits = vals.map(function (v) { return C128[v]; }).join("") + "1100011101011";
    var x = 0, r = "";
    for (i = 0; i < bits.length; i++) { if (bits[i] === "1") r += '<rect x="' + x + '" y="0" width="1" height="40"/>'; x++; }
    return '<svg class="tkb-bc" viewBox="-10 0 ' + (bits.length + 20) + ' 40" preserveAspectRatio="none" role="img" aria-label="票號條碼 ' + esc(txt) + '">' + r + '</svg>';
  }
  function doneQR(t, ev) { return !!(t && t.qr && isLive(t) && qrUnlocked(t.event || ev)); }   /* B356T：只有登入後拿到自己的有效票（有 qr）才畫 */
  function doneHTML() {
    var dn = S.done || {}, ev = buyEvent(dn.evId) || eventById(dn.evId) || {}, t = ticketById(dn.ticketId) || ticketsFor(dn.evId)[0] || null;
    if (v2EvOk(dn.evId, ev) && !dn.ticketId) { var dm = ticketsFor(dn.evId); t = dm.length > (Number(dn.before) || 0) ? dm.slice().sort(function (a, b) { return String(a.issuedAt || "").localeCompare(String(b.issuedAt || "")); }).pop() : null; }   // B423T：同場舊票不能冒充這次買的票
    var X = bt(ev), d = tw(ev.startAt), mmdd = d ? (d.getUTCMonth() + 1) + "." + ("0" + d.getUTCDate()).slice(-2) : "";
    var tierLbl = t ? (t.tier === "ga" ? "GENERAL" : String(t.tier || "").toUpperCase()) : "";
    if (dn.pending) return doneWaitHTML(dn);   // B359T：付款確認中也在這頁
    var h = '<div class="tk-bar tkb-bar"><button disabled style="opacity:0"></button><div class="c">購買成功</div><button class="r" disabled style="opacity:0"></button></div>';
    h += '<div class="tkb-ok"><div class="ck">' + ic("check", "bi") + '</div><h2>購買成功</h2><p>' + (t && t.tierName ? '<span>' + esc(t.tierName) + '</span>' + '<br>' : '') + '<span>已收進「我的票」</span></p>' + sumMail(S.ost && S.ost.paid && S.ost.emailed && S.ost.eventId === dn.evId ? "門票信已寄出，" : "門票信會寄到你的信箱，", false) + '</div>';   // B472T：查垃圾信件提醒   /* B357T：後台說信已送出才寫 */
    h += movedHTML(dn.evId);
    if (t && v2ok(t, v2Ev(t))) h += '<div class="tk-sum-v2">' + v2Card(t, v2Ev(t)) + '</div>';
    else h += '<div class="tkb-tkt"><div class="im"><img src="' + esc(asset(BUY_TEXT.assets.ticket)) + '" alt=""><div class="fd"></div>' +
      (tierLbl ? '<em class="bd">' + esc(tierLbl) + '</em>' : '') +
      '<div class="tx"><span>' + esc(X.kicker) + '</span><b>' + esc(X.short) + '</b><i>' + esc(mmdd) + ' <small>' + esc(X.city) + '</small></i></div>' +
      (t && t.seatId ? '<div class="no"><b>' + esc(seatTag(t)) + '</b></div>' : '') + '</div>' +
      '<div class="stub' + (doneQR(t, ev) ? ' qr' : ' wait') + '">' + (doneQR(t, ev) ? '<div class="cap">入場 QR</div><canvas class="tkd-qr" id="tkd-qr" width="480" height="480" aria-label="入場 QR"></canvas><div class="id">' + esc(t.id) + '</div>' : '<div class="cap">入場 QR 準備中…</div>' + (t ? '<div class="id">' + esc(t.id) + '</div>' : '')) + '</div></div>';   /* B356T：成功頁直接放真正的入場 QR（跟票夾同一份 t.qr），不再放票號條碼和說明 */
    h += mDoneHTML(dn.evId);
    if (t && t.tier === "ga" && ev.photoPrice > 0 && ev.photoOnSale !== false && !ppOwned(ev.id)) h += '<div class="tkb-pp"><div class="tx"><b>📸 加購生日牆合照</b><span>在生日牆與 CHANCE 合照一次，成片全數下載</span></div><button class="tkb-cta" data-act="buy-pp" data-ev="' + esc(ev.id) + '">' + nt(ev.photoPrice) + ' 加購</button></div>';
    h += '<button class="tkb-cta wide" data-act="done-wallet">查看我的票 <i>→</i></button><button class="tkb-cta ghost wide" data-act="done-close">回到 SHOP</button>';
    h += a2hsHint();
    return '<div class="tkb">' + h + '</div>';
  }
  /* B359T：付款回來、票還沒出現 → 成功頁先顯示確認中。後台（M3.3 /ticket/order）確認付款才寫「付款已確認」 */
  function doneWaitHTML(dn) {
    if (is14(dn.evId)) return p14Wait(dn);
    var os = S.ost && S.ost.eventId === dn.evId ? S.ost : null, paid = !!(os && os.paid), failed = paid && os.ticket === "failed", spin = dn.pending === "check";
    if (failed && os.dup) return '<div class="tkb"><div class="tk-bar tkb-bar"><button data-act="done-close" class="tk-back" aria-label="返回（SHOP）"><span class="chev">‹</span>返回</button><div class="c">確認付款</div><button class="r" disabled style="opacity:0"></button></div><div class="tkb-ok tkb-wait"><div class="ck">⏳</div><h2 id="tk-payh">這張票付了兩次</h2><p id="tk-payn">先付的那筆已經出票，請到「我的票」看。這一筆會全額退款，不用再付。</p></div><button class="tkb-cta ghost wide" data-act="done-close">回到 SHOP</button></div>';   // B363T
    if (failed && os.late) return '<div class="tkb"><div class="tk-bar tkb-bar"><button data-act="done-close" class="tk-back" aria-label="返回（SHOP）"><span class="chev">‹</span>返回</button><div class="c">確認付款</div><button class="r" disabled style="opacity:0"></button></div><div class="tkb-ok tkb-wait"><div class="ck">⏳</div><div class="tk-eyebrow" id="tk-paye">Payment received late</div><h2 id="tk-payh">' + lateTx() + '</h2><p id="tk-payn">這筆付款會全額退款，請不要重複購買。主辦會盡快用 email 聯絡你。</p></div><button class="tkb-cta ghost wide" data-act="done-close">回到 SHOP</button></div>';   // B363T
    var h = '<div class="tk-bar tkb-bar"><button data-act="done-close" class="tk-back" aria-label="返回（SHOP）"><span class="chev">‹</span>返回</button><div class="c">確認付款</div><button class="r" disabled style="opacity:0"></button></div>';
    h += '<div class="tkb-ok tkb-wait">' + (spin ? '<div class="tk-spin"></div>' : '<div class="ck">⏳</div>') +
      '<div class="tk-eyebrow" id="tk-paye">' + (paid ? "Payment confirmed" : "Checking") + '</div>' +
      '<h2 id="tk-payh">' + (failed ? "付款已確認，票券還在處理" : paid ? (spin ? "付款成功，票券準備中…" : "付款成功，票券準備中") : (spin ? "正在確認付款，請稍等一下。" : "我們還在確認這筆付款。")) + '</h2>' +
      '<p id="tk-payn">' + (failed ? "這筆付款已經確認，但出票延遲，主辦會盡快補發到「我的票」和你的信箱。請不要重新購買。" : spin ? (paid ? "付款已經成功。人多的時候票會排隊出，最多一兩分鐘，別關掉這個畫面，也不需要重新購買。" : "我們正在為你準備這次的相遇。別關掉這個畫面。") : paid ? "票券一進來就會出現在「我的票」。請按「重新確認」，不需要重新購買。" : "如果你已經付款，請先不要重複購買，可稍後再查詢。") + '</p>' +
      (!spin && !paid ? '<p>也可以按「重新確認」查看最新狀態。</p>' : '') + '<div id="tk-payr">' + (paid && !failed ? sumRecap(dn.evId) : '') + '</div></div>';
    if (!spin) h += '<button class="tkb-cta wide" data-act="done-repoll">重新確認 <i>↻</i></button><button class="tkb-cta ghost wide" data-act="done-close">回到 SHOP</button>';
    return '<div class="tkb">' + h + '</div>';
  }

  (function () { if (document.getElementById("b438-css")) return; var l = document.createElement("link"); l.id = "b438-css"; l.rel = "stylesheet"; l.href = asset("ticket-b441.css") + "?v=B568T-1"; document.head.appendChild(l); var f = document.createElement("link"); f.rel = "stylesheet"; f.href = "https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400..500&family=Inter:wght@400;700&family=Noto+Sans+TC:wght@400;700&family=Noto+Serif+TC:wght@500&display=swap"; document.head.appendChild(f); })();   /* B441T：C 封面、付款 B 定稿視覺 */
  /* B444T：手機按住時 :active 不一定成立，三顆購票按鈕另外掛 is-press；只改外觀，不攔事件 */
  (function () {
    var on = null, SEL = ".sv3-block:not([disabled]),.la-noir .la-foot .la-cta,.tk-layer .tkb.co-noir .tkb-foot .tkb-cta,.sk-seat .sk-ok";
    function off() { if (on) { on.classList.remove("is-press"); on = null; } }
    document.addEventListener("pointerdown", function (e) {
      off(); var b = e.target && e.target.closest && e.target.closest(SEL); if (!b || b.disabled) return;
      on = b.classList.contains("sv3-block") ? b.querySelector(".sv3-buy") : b; if (!on) return;
      on.classList.add("is-press"); b.addEventListener("pointerleave", off, { once: true, passive: true });
    }, { capture: true, passive: true });
    window.addEventListener("pointerup", off, { capture: true, passive: true });
    window.addEventListener("pointercancel", off, { capture: true, passive: true });
  })();
  (function(){ if(document.getElementById('tkb-style')) return; var st=document.createElement('style'); st.id='tkb-style'; st.textContent="details.la-key{scroll-margin-top:84px}.la-upd{grid-column:1/-1;display:grid;grid-template-columns:subgrid;gap:9px 14px;margin:6px -12px 4px;padding:14px 12px 12px;border:1.5px solid #d6b66f;border-radius:14px;background:rgba(214,182,111,.07)}.la-upd-h,.la-upd-tag{display:inline-block;font-size:15px;font-weight:700;line-height:1;color:#141008;background:#d6b66f;border-radius:999px;padding:6px 11px}.la-upd-h{grid-column:1/-1;justify-self:start;margin:0 0 2px}.la-upd-pn{border:1.5px solid #d6b66f;border-radius:12px;padding:10px 12px;background:rgba(214,182,111,.07)}.la-upd-t{margin:14px -12px 0;padding:2px 12px 6px;border:1.5px solid #d6b66f;border-radius:14px;background:rgba(214,182,111,.07)}.la-upd-tag{margin-left:10px;vertical-align:2px}.la-terms{margin:14px 0 0;padding:16px;border:1px solid rgba(255,236,200,.16);border-radius:12px}.la-terms-h{margin:0;font-size:20px;font-weight:600;color:#E6CB95}.la-terms-d{margin:4px 0 0;font-size:15px;color:#bfb4a2}.la-terms-red{margin:12px 0;padding:12px 14px;border:2px solid #ff5a5f;border-radius:12px}.la-terms-t{margin:0 0 6px;font-size:17px;font-weight:700;color:#ff5a5f;-webkit-text-fill-color:#ff5a5f}.la-terms-red ul{margin:0;padding:0 0 0 1.1em}.la-terms-red li{margin:6px 0;font-size:16.5px;line-height:1.6;color:#EFE7DA}.la-terms-red li span{display:block}.la-terms-btn{display:block;width:100%;margin:4px 0 0;padding:13px;border:1.5px solid #d8b878;border-radius:12px;background:transparent;font-size:17px;font-weight:600;color:#E6CB95;text-align:center;cursor:pointer}.tk-layer[data-layer=checkout] small.tk-seathint{display:block;margin-top:10px}.la-key .la-info-lead{margin-bottom:14px}.la-key-v{margin:0 0 14px;padding:14px;border:1px solid rgba(230,203,149,.3);border-radius:12px;background:rgba(230,203,149,.09)}.la-key-v b{display:block;font:600 28px/1.2 'Noto Serif TC',serif;color:#E6CB95}.la-key-v span{display:block;margin-top:2px;font-size:14px;color:#cfc6b6}.la-key-v ul{list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;padding:0}.la-key-v li{padding:5px 11px;border-radius:999px;background:rgba(255,236,200,.12);font-size:14.5px;color:#EFE7DA}.la-key-ul{margin:0;padding:0 0 0 1.1em}.la-key-ul li{margin:0 0 5px}.la-key-pn{margin:8px 0 0;font-size:15px;line-height:1.5;color:#bfa976}.la-key-r{display:grid;grid-template-columns:auto 1fr;gap:9px 14px;margin:0 0 14px}.la-key-r dt{font-size:14px;line-height:1.55;color:#bfa976;white-space:nowrap}.la-key-r dd{margin:0;font-size:15.5px;line-height:1.5;color:#EFE7DA}.la-key-n{margin:0 0 14px;padding-top:12px;border-top:1px solid rgba(255,236,200,.1);font-size:13.5px;line-height:1.5;color:#a89f90}.tk-layer[data-layer=checkout] .tk-seatrow{display:grid!important;grid-template-columns:1fr auto;align-items:center;gap:2px 12px}.tk-layer[data-layer=checkout] .tk-seatrow>span{grid-column:1;grid-row:1;font-size:15px}.tk-layer[data-layer=checkout] .tk-seatrow>b{grid-column:1;grid-row:2;margin:0;min-width:0;font:700 clamp(30px,10vw,44px)/1.15 'Noto Serif TC',serif;letter-spacing:.02em;text-align:left;overflow-wrap:anywhere}.tk-layer[data-layer=checkout] .tk-seatrow>b.many{font-size:24px;line-height:1.3}.tk-layer[data-layer=checkout] .tk-seatrow>.tk-seatgo{grid-column:2;grid-row:1/3}.tkc-who{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:20px 0 0;padding:14px;border:1px solid #d2c19f;border-radius:12px;background:#f3ead8;color:#2a2219}.tkc-who>div{min-width:0}.tkc-who small{display:block;font-size:13px;color:#6f6351}.tkc-who b{display:block;font-size:17px}.tkc-who span{display:block;font-size:14px;line-height:1.45;color:#5b4f3c;overflow-wrap:anywhere}.tkc-terms{margin:14px 0 0;border-radius:14px;background:#14120f;color:#efe7da;overflow:hidden}.tkc-thead{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:60px;padding:12px 16px;border:0;background:none;color:inherit;font:inherit;text-align:left}.tkc-thead b{display:block;font-size:17px}.tkc-thead small{display:block;margin-top:2px;font-size:13.5px;color:#d9c79f}.tkc-thead i{font-style:normal;font-size:24px;line-height:1;color:#d9c79f;transition:transform .2s}.tkc-thead[aria-expanded=true] i{transform:rotate(90deg)}.tkc-tbody{padding:0 14px 16px}.tkc-tbody[hidden]{display:none}.tkc-tbody .tk-hold{margin:0 0 12px}.tkc-tbody .tkc-entry{margin:0 0 12px}.tkc-tbody .tkc-note{margin:0 0 12px}.tkc-tbody .la-info{margin:0 0 12px;padding:14px;background:none}.tkc-full{margin-top:4px;color:#e4dccd;font-size:14.5px;line-height:1.6}.tkc-full h4{margin:0 0 6px;font-size:17px;color:#E6CB95}.tkc-full .pt{margin:14px 0 4px;font-weight:600;color:#E6CB95}.tkc-full ul{margin:0;padding-left:18px}.tkc-full .nt{margin-top:12px;font-size:13px;color:#a89f90}.tkc-agree{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;margin:12px 0 0;padding:12px 14px;border:1.5px solid #a98d58;border-radius:12px;background:#fff8e9;color:#2a2219;font:inherit;font-size:16px;font-weight:600;text-align:left}.tkc-agree i{position:relative;flex:none;width:26px;height:26px;border:2px solid #8b7547;border-radius:7px;background:#fff}.tkc-agree.on i{border-color:#2a2219;background:#2a2219}.tkc-agree.on i::after{content:'';position:absolute;left:7px;top:2px;width:7px;height:13px;border:solid #fff8e9;border-width:0 3px 3px 0;transform:rotate(42deg)}.tkc-agree[aria-disabled=true]{opacity:.62}.tkc-refund{margin:8px 2px 0;font-size:13.5px;line-height:1.5;color:#5b4f3c}.tkb-cta.wait{filter:saturate(.35) brightness(.72)}.sv3-lead{margin:8px 0 0;font-family:'Noto Serif TC',serif;font-size:14px;line-height:1.5;letter-spacing:.06em;color:var(--sv3-gold)}.la-info-lead{margin:0 0 12px;font-weight:600}.tkm-lead{margin:-2px 0 10px;font-size:14px;line-height:1.5;opacity:.82}.tkb-almost{margin:14px 0 2px;text-align:center;font-size:16px;font-weight:600;line-height:1.5}.tk-seathint b{display:block;margin-bottom:2px;font-size:13.5px;font-weight:600;color:#5b4a2f}small.tk-seathint{color:#6f6351}.tk-seathint span{display:block}.la-how2{word-break:keep-all}.la-how,.la-how2,.tk-sum-hd h2,.tk-sum-hd p,.sv3-lead,.tk-big h3{text-wrap:balance}.tk-layer .tk-sum.has-v2 .tk-sum-hd p{display:block;margin:3px 0 0;font-size:15px;line-height:1.5}.tkb-mail span{color:#d9d2c4}@media (max-width:360px){.tkb-foot .tkb-cta.wide[data-act=co-pay]{font-size:15px!important;letter-spacing:0!important;padding-left:10px!important;padding-right:10px!important;white-space:nowrap}}.tk-seatrow{display:flex;align-items:center;gap:10px}.tk-seathint{display:block;margin:-6px 0 10px;font-size:12px;line-height:1.5;color:#9c9589}.tk-hold-cd.soon b{color:#f08a7a}.tk-moved{margin:12px 16px 0;padding:10px 12px;border-radius:10px;background:rgba(216,188,128,.14);color:#e8d9b5;font-size:13px;line-height:1.55}.tk-moved div+div{margin-top:4px}.tk-seatrow b{flex:1;min-width:0;font-size:15px;line-height:1.4;text-align:left}.tk-seatrow .tk-seatgo{flex:none;min-width:64px;width:auto;height:40px;padding:0 14px;border:1px solid #8c6f3a;border-radius:20px;background:none;color:#6d5426;font:inherit;font-size:15px;font-weight:600;cursor:pointer}.tk-v2-meta.has-seat{top:93.3%}.tk-v2-meta .tk-v2-seat{font-size:1.35em;font-weight:700;line-height:1.2;color:#fff}\n/* B202T 購買頁 · 沿用 --tkg 金色 token */\n.tk-layer[data-layer=buy],.tk-layer[data-layer=checkout],.tk-layer[data-layer=done]{padding-bottom:0;background:#080808}\n.tkb{--tkp:22px;--g:var(--tkg,#e5be7d);--g2:var(--tkg2,#f0d4a5);--ink:#f3eee6;--mut:#a39a91;--line:rgba(229,190,125,.14);--card:#121011;\n  min-height:100%;display:flex;flex-direction:column;color:var(--ink);font-family:-apple-system,\"SF Pro Text\",\"PingFang TC\",\"Noto Sans TC\",sans-serif;-webkit-font-smoothing:antialiased}\n.tkb .bi{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;flex:none}\n.tkb .bi.s{width:15px;height:15px}\n.tkb-bar{position:sticky;top:0;background:linear-gradient(#080808e6,#08080800)!important;border-bottom:0!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}\n.tkb-bar .c{font:500 12px/1.2 var(--shop-serif,Georgia,serif)!important;letter-spacing:.3em!important}\n.tkb-mine{font:500 13px/1 -apple-system,sans-serif!important;color:var(--g)!important;letter-spacing:.02em;white-space:nowrap}\n.tkb-mine b{display:inline-grid;place-items:center;min-width:18px;height:18px;margin-left:3px;border-radius:9px;background:var(--g);color:#140f08;font-size:11px}\n/* Hero */\n.tkb-hero{position:relative;margin:calc(-52px - env(safe-area-inset-top)) calc(-1 * var(--tkp)) 0;aspect-ratio:1/.76;overflow:hidden;background:#0b0806}\n.tkb-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 16%}\n.tkb-hero-fade{position:absolute;inset:0;background:linear-gradient(180deg,#080808b0 0%,#08080800 22%,#08080800 45%,#080808c8 78%,#080808 100%),linear-gradient(90deg,#080808a8 0%,#08080800 62%)}\n.tkb-hero-tx{position:absolute;left:24px;right:24px;bottom:12px}\n.tkb-hero-tx .k{font:500 16px/1 var(--shop-serif,Georgia,serif);letter-spacing:.2em;color:#efe4d2;margin-bottom:6px}\n.tkb-hero-tx .t{font:500 clamp(38px,11.4vw,50px)/.9 var(--shop-serif,Georgia,serif);letter-spacing:.01em;color:var(--g2);text-transform:uppercase;text-shadow:0 2px 24px #000a}\n.tkb-hero-tx .d{display:flex;align-items:baseline;gap:12px;margin-top:10px}\n.tkb-hero-tx .d b{font:400 clamp(30px,8.8vw,38px)/1 var(--shop-serif,Georgia,serif);color:#f3eee6;letter-spacing:.01em}\n.tkb-hero-tx .d span{font:500 11px/1 var(--shop-serif,Georgia,serif);letter-spacing:.24em;color:#d8cbb8}\n.tkb-hero-tx .g{margin-top:9px;font:500 10px/1.2 var(--shop-serif,Georgia,serif);letter-spacing:.22em;color:#bfb1a0}\n/* 活動摘要 */\n.tkb-sum{display:grid;grid-template-columns:1fr 1.25fr .9fr;gap:6px;margin:10px 0 12px;padding:12px 10px;border:1px solid var(--line);border-radius:14px;background:#0f0d0e}\n.tkb-sum>div{display:flex;align-items:center;gap:8px;min-width:0;color:var(--g)}\n.tkb-sum>div+div{border-left:1px solid #ffffff0d;padding-left:8px}\n.tkb-sum p{margin:0;min-width:0}\n.tkb-sum b{display:block;font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.tkb-sum span{display:block;font-size:11px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.tkb-sec{font-size:13px;font-weight:600;color:#d9d1c7;letter-spacing:.04em;margin:0 2px 10px}\n.tkb-sec2{font-size:11px;color:var(--mut);text-align:center;margin-top:8px}\n/* 票種列 */\n.tkb-list{display:flex;flex-direction:column;gap:9px}\n.tkb-row{position:relative;display:grid;grid-template-columns:46px 1fr auto;column-gap:12px;row-gap:0;align-items:start;padding:12px 12px 11px 13px;border:1px solid #ffffff12;border-radius:16px;background:var(--card);cursor:pointer;transition:border-color .18s,background .18s,transform .12s;-webkit-tap-highlight-color:transparent}\n.tkb-row:active{transform:scale(.99)}\n.tkb-row.vv{border-color:rgba(229,190,125,.28)}\n.tkb-row.sel{border-color:var(--g);background:linear-gradient(135deg,rgba(229,190,125,.16),rgba(229,190,125,.04) 60%),var(--card);box-shadow:0 0 0 1px rgba(229,190,125,.25) inset}\n.tkb-row.off{opacity:.55;cursor:default}\n.tkb-row.static{cursor:default}\n.tkb-row .ib{grid-row:1/3;width:46px;height:46px;border-radius:12px;display:grid;place-items:center;color:var(--g);background:linear-gradient(145deg,#2a2016,#171210);border:1px solid rgba(229,190,125,.22)}\n.tkb-row .ib .bi{width:24px;height:24px}\n.tkb-row .mid{min-width:0}\n.tkb-row .nm{font-size:16px;font-weight:600;color:var(--ink);display:flex;align-items:center;gap:7px}\n.tkb-row .lim{font-style:normal;font:600 9px/1 -apple-system,sans-serif;letter-spacing:.16em;color:var(--g);border:1px solid rgba(229,190,125,.45);border-radius:4px;padding:3px 5px}\n.tkb-row .meta{font-size:12px;color:var(--mut);margin-top:3px}\n.tkb-row em{display:inline-block;font-style:normal;font-size:11.5px;color:#d8a9a0;margin-top:6px}\n.tkb-row em.own{color:#9fd8b0}\n.tkb-chips{grid-column:2/4;display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;min-width:0;padding-right:24px}\n.tkb-chips span{font-size:11px;line-height:1;color:#d9cfc2;background:#1e1a1a;border:1px solid #ffffff10;border-radius:6px;padding:5px 7px;white-space:nowrap}\n.tkb-row .rt{display:flex;flex-direction:column;align-items:flex-end;gap:9px}\n.tkb-row .pr{font:500 17px/1 var(--shop-serif,Georgia,serif);color:var(--g2);letter-spacing:.02em;white-space:nowrap}\n.tkb-row .rd{width:20px;height:20px;border-radius:50%;border:1.5px solid #6d6258;display:grid;place-items:center}\n.tkb-row.sel .rd{border-color:var(--g)}\n.tkb-row.sel .rd::after{content:\"\";width:10px;height:10px;border-radius:50%;background:var(--g)}\n.tkb-row .more{position:absolute;right:4px;bottom:5px;width:32px;height:30px;margin:0;padding:0;display:grid;place-items:center;color:#9c9187;background:none;border:0;border-radius:8px;-webkit-appearance:none;appearance:none}\n.tkb-row .more:active{background:#ffffff0d}\n.tkb-row.static .more,.tkb-row.static .rd{display:none}\n.tkb-fine{font-size:11px;line-height:1.6;color:#8a8178;margin:12px 2px 0}\n/* 底部固定購買列 */\n.tkb-foot{position:sticky;bottom:0;margin:auto calc(-1 * var(--tkp)) 0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:12px;background:linear-gradient(#0d0b0cf2,#0a0909);border-top:1px solid var(--line);box-shadow:0 -12px 30px #000c;z-index:4}\n.tkb-list+.tkb-fine+.tkb-foot{margin-top:18px}\n.tkb-foot img{width:44px;height:44px;border-radius:10px;object-fit:cover;border:1px solid rgba(229,190,125,.3)}\n.tkb-foot .fx{flex:1;min-width:0}\n.tkb-foot .fx span{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.tkb-foot .fx b{display:block;font:500 20px/1.2 var(--shop-serif,Georgia,serif);color:var(--g2)}\n.tkb-foot .fx b.dim{font:600 14px/1.4 -apple-system,sans-serif;color:#d9d1c7}\n.tkb-foot.solo{flex-direction:column;align-items:stretch;gap:0}\n.tkb-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:50px;padding:0 22px;border-radius:25px;border:0;font:700 15px/1 -apple-system,\"PingFang TC\",sans-serif;letter-spacing:.04em;color:#1a1208;background:linear-gradient(180deg,#f4dcae,#dcb173);box-shadow:0 6px 18px rgba(229,190,125,.22);cursor:pointer;white-space:nowrap}\n.tkb-cta i{font-style:normal;font-size:17px}\n.tkb-cta:active{transform:scale(.98)}\n.tkb-cta[disabled]{background:#2a2522;color:#8f857b;box-shadow:none;cursor:default}\n.tkb-cta.ghost{background:transparent;color:var(--ink);border:1px solid #ffffff2a;box-shadow:none}\n.tkb-cta.wide{width:100%;height:54px;border-radius:14px;margin-top:10px}\n.tkb-foot .tkb-cta.wide{margin-top:0}\n/* 票種詳情 Bottom Sheet */\n.tkb-shbox{padding-top:26px!important;position:relative}\n.tkb-shbox::before{content:\"\";position:absolute;top:9px;left:50%;width:40px;height:4px;border-radius:2px;background:#ffffff2e;transform:translateX(-50%)}\n.tkb-sh{position:relative;color:#f3eee6;font-family:-apple-system,\"PingFang TC\",sans-serif}\n.tkb-sh .bi{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}\n.tkb-sh .x{position:absolute;right:-6px;top:-14px;width:36px;height:36px;display:grid;place-items:center;color:#cfc5b9;background:none;border:0}\n.tkb-sh .hd{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;padding:4px 0 16px;border-bottom:1px solid #ffffff12}\n.tkb-sh .hd .ib{width:52px;height:52px;border-radius:12px;display:grid;place-items:center;color:var(--tkg,#e5be7d);background:linear-gradient(145deg,#2a2016,#171210);border:1px solid rgba(229,190,125,.25)}\n.tkb-sh .hd .ib .bi{width:26px;height:26px}\n.tkb-sh .hd b{display:block;font-size:18px;font-weight:600}\n.tkb-sh .hd span{display:block;font-size:12px;color:#a39a91;margin-top:2px}\n.tkb-sh .hd em{font:500 19px/1 'Cormorant Garamond',Georgia,serif;font-style:normal;color:#f0d4a5}\n.tkb-sh .pt{font-size:13px;font-weight:600;color:#d9d1c7;margin:16px 0 8px}\n.tkb-sh ul{list-style:none;margin:0;padding:0}\n.tkb-sh li{display:flex;align-items:center;gap:12px;font-size:15px;padding:8px 0;color:#ece6dd}\n.tkb-sh li i{width:34px;height:34px;flex:none;display:grid;place-items:center;border-radius:9px;background:#1d1917;border:1px solid #ffffff12;color:var(--tkg,#e5be7d)}\n.tkb-sh .nt{font-size:11.5px;color:#8f867c;margin-top:10px;line-height:1.6}\n.tkb-sh .tkb-pick{margin-top:16px;height:52px;font-size:15px}\n/* 購買確認頁 */\n.tkb-ev{display:grid;grid-template-columns:104px 1fr;gap:16px;margin:10px 0 22px;padding-bottom:20px;border-bottom:1px solid #ffffff10}\n.tkb-ev .po{position:relative;width:104px;height:132px;border-radius:10px;overflow:hidden;border:1px solid rgba(229,190,125,.3)}\n.tkb-ev .po img{width:100%;height:100%;object-fit:cover}\n.tkb-ev .pt{position:absolute;left:0;right:0;bottom:0;padding:18px 8px 7px;background:linear-gradient(#08080800,#080808e0)}\n.tkb-ev .pt span{display:block;font:500 7px/1 var(--shop-serif,Georgia,serif);letter-spacing:.2em;color:#e9dfcf}\n.tkb-ev .pt b{display:block;font:500 11px/1.05 var(--shop-serif,Georgia,serif);color:var(--g2);letter-spacing:.02em;margin-top:2px}\n.tkb-ev .pt i{display:block;font:400 15px/1 var(--shop-serif,Georgia,serif);font-style:normal;color:#f3eee6;margin-top:3px}\n.tkb-ev h3{margin:2px 0 10px;font:500 21px/1.2 var(--shop-cn,'Noto Serif TC',serif);color:var(--ink)}\n.tkb-ev p{margin:0 0 7px;display:flex;align-items:center;gap:8px;font-size:13.5px;color:#d7cec3}\n.tkb-ev p .bi{color:var(--g)}\n.tkb-qty{margin:22px 0 16px}\n.tkb-qty .row{display:flex;align-items:center;gap:14px}\n.tkb-qty .stp{display:grid;grid-template-columns:44px 52px 44px;height:44px;border:1px solid #ffffff1c;border-radius:12px;overflow:hidden;background:#121011}\n.tkb-qty .stp button{border:0;background:#1a1717;color:#6d655e;font-size:20px}\n.tkb-qty .stp b{display:grid;place-items:center;font-size:17px;border-left:1px solid #ffffff12;border-right:1px solid #ffffff12}\n.tkb-qty .row span{font-size:12px;color:var(--mut)}\n.tkb-seat,.tkb-mail,.tkb-addon{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#121011;border:1.5px solid #ffffff1a;border-radius:16px;padding:14px;margin:0 0 14px;color:inherit;font:inherit;cursor:pointer}\n.tkb-addon.on{border-color:var(--g);background:linear-gradient(135deg,#221a10,#15110c)}\n.tkb-addon .bx{flex:0 0 24px;height:24px;border-radius:7px;border:1.5px solid #ffffff4d;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:15px;font-weight:700;color:#1a1409}\n.tkb-addon.on .bx{background:var(--g);border-color:var(--g)}\n.tkb-addon .tx{flex:1;min-width:0}.tkb-addon b{display:block;font-size:16px;color:#f3eee6}.tkb-addon small{display:block;margin-top:3px;font-size:13px;line-height:1.5;color:#b9aea1}\n.tkb-addon em{font-style:normal;font-size:16px;font-weight:600;color:var(--g2,#f1ddb0);white-space:nowrap}\n.tkb-pp{display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,#221a10,#15110c);border:1px solid rgba(216,188,128,.35);border-radius:16px;padding:14px;margin-bottom:12px}\n.tkb-pp .tx{flex:1;min-width:0}.tkb-pp b{display:block;font-size:16px;color:#f3eee6}.tkb-pp span{display:block;margin-top:3px;font-size:13px;line-height:1.5;color:#b9aea1}\n.tkb-pp .tkb-cta{flex:0 0 auto;padding:0 16px;height:44px;font-size:15px}\n.tkb-okinfo{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;line-height:1.6;color:#cfc5b9;background:#12100f;border:1px solid #ffffff0f;border-radius:12px;padding:10px 12px;margin-bottom:10px}\n.tkb-seat .bi,.tkb-mail .bi,.tkb-okinfo .bi{color:var(--g);margin-top:3px}\n.tkb-seat b,.tkb-mail b,.tkb-okinfo b{color:var(--g2);font-weight:600}\n.tkb-in{margin:0 0 6px!important}\n.tkb-total{display:flex;align-items:baseline;justify-content:space-between;margin:14px 2px 0;padding-top:16px;border-top:1px solid #ffffff10}\n.tkb-total span{font-size:14px;font-weight:600;color:#d9d1c7}\n.tkb-total b{font:500 34px/1 var(--shop-serif,Georgia,serif);color:var(--g2);letter-spacing:.01em}\n.tkb .tk-msg{min-height:0}\n/* 購買成功頁 */\n.tkb-ok{text-align:center;margin:18px 0 20px}\n.tkb-ok .ck{width:66px;height:66px;margin:0 auto 14px;border-radius:50%;border:2px solid var(--g);display:grid;place-items:center;color:var(--g);box-shadow:0 0 30px rgba(229,190,125,.2)}\n.tkb-ok .ck .bi{width:32px;height:32px;stroke-width:2}\n.tkb-ok h2{margin:0;font:600 24px/1.3 var(--shop-cn,'Noto Serif TC',serif);color:var(--ink);letter-spacing:.06em}\n.tkb-ok p{margin:6px 0 0;font-size:13.5px;color:var(--mut)}\n.tkb-tkt{position:relative;margin:0 6px 14px;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 20px 50px #000c,0 0 0 1px rgba(229,190,125,.35)}\n.tkb-tkt .im{position:relative;aspect-ratio:1/.78;background:#0b0806}\n.tkb-tkt .im img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}\n.tkb-tkt .fd{position:absolute;inset:0;background:linear-gradient(180deg,#08080800 35%,#080808d8 100%)}\n.tkb-tkt .bd{position:absolute;top:14px;right:16px;font:500 18px/1 var(--shop-serif,Georgia,serif);font-style:normal;letter-spacing:.12em;color:var(--g2)}\n.tkb-tkt .tx{position:absolute;left:18px;bottom:16px}\n.tkb-tkt .tx span{display:block;font:500 10px/1 var(--shop-serif,Georgia,serif);letter-spacing:.22em;color:#e9dfcf}\n.tkb-tkt .tx b{display:block;font:500 20px/1.05 var(--shop-serif,Georgia,serif);color:var(--g2);margin-top:4px}\n.tkb-tkt .tx i{display:block;font:400 26px/1 var(--shop-serif,Georgia,serif);font-style:normal;color:#f3eee6;margin-top:6px}\n.tkb-tkt .tx small{font-size:10px;letter-spacing:.2em;color:#d8cbb8;margin-left:6px}\n.tkb-tkt .no{position:absolute;right:16px;bottom:16px;font:500 11px/1 var(--shop-serif,Georgia,serif);letter-spacing:.14em;color:#d8cbb8;text-align:right}\n.tkb-tkt .no b{display:block;font:500 26px/1 var(--shop-serif,Georgia,serif);color:var(--g2);letter-spacing:.04em;margin-top:3px}\n.tkb-tkt .stub{position:relative;padding:14px 16px 12px;background:#faf8f3;border-top:2px dashed #d9d2c4}\n.tkb-tkt .stub::before,.tkb-tkt .stub::after{content:\"\";position:absolute;top:-11px;width:20px;height:20px;border-radius:50%;background:#080808}\n.tkb-tkt .stub::before{left:-10px}.tkb-tkt .stub::after{right:-10px}\n.tkb-bc{display:block;width:100%;height:52px;fill:#111}\n.tkb-tkt .id{margin-top:6px;text-align:center;font:600 12px/1 ui-monospace,\"SF Mono\",monospace;letter-spacing:.12em;color:#2a2622}\n.tkb .tk-a2hs{margin-top:12px}\n.tkb-okinfo{margin:0 6px 4px}\n.tkb-hint{font-size:13px;color:#a39a91;margin:0 2px 8px;line-height:1.5}\n/* B210T 工作人員拍照掃碼 */\n.pps{padding:0 16px 40px}\n.pps-cam{position:relative;aspect-ratio:1/1;border-radius:20px;overflow:hidden;background:#000;margin:6px 0 12px}\n.pps-cam video{width:100%;height:100%;object-fit:cover;display:block}\n.pps-cam .fr{position:absolute;inset:16%;border:2px solid rgba(216,188,128,.9);border-radius:18px;box-shadow:0 0 0 999px rgba(0,0,0,.35)}\n.pps-camtxt{position:absolute;left:12px;right:12px;bottom:12px;text-align:center;font-size:14px;color:#f3eee6}\n.pps-camtxt button{margin-left:6px;border:1px solid #d8bc80;background:none;color:#d8bc80;border-radius:10px;padding:6px 10px;font:inherit}\n.pps-res .idle{padding:18px;border-radius:16px;background:#121011;color:#8f867c;text-align:center;font-size:15px}\n.pps-res .card{padding:16px 18px;border-radius:16px}\n.pps-res .card.ok{background:#11301b;border:1px solid #2f8a4f}\n.pps-res .card.bad{background:#3a1515;border:1px solid #b44}\n.pps-res .card b{display:block;font-size:22px;line-height:1.3;color:#fff}\n.pps-res .card span{display:block;margin-top:4px;font-size:14px;color:#d9d1c7}\n.pps-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}\n.pps-btns .tk-btn{margin:0}\n.pps-stat{font-size:13px;line-height:1.5;color:#a39a91;margin:4px 2px 10px}.pps-stat b{color:#f3eee6}.pps-stat em{color:#e0b36b;font-style:normal}\n.pps-list .r{display:grid;grid-template-columns:70px 1fr auto 40px;gap:8px;align-items:center;padding:10px 4px;border-bottom:1px solid #ffffff10;font-size:15px}\n.pps-list .r i{font-style:normal;color:#a39a91;font-variant-numeric:tabular-nums}\n.pps-list .r b{color:#f3eee6;font-weight:600}\n.pps-list .r span{color:#a39a91;font-size:13px}\n.pps-list .r em{font-style:normal;text-align:right;color:#8fd39a}\n.pps-list .r.un{opacity:.45}.pps-list .r.un b{text-decoration:line-through}\n.pps-list .r.er b,.pps-list .r.er em{color:#e6a3a3}\n.pps-list .empty{color:#8f867c;font-size:14px;padding:12px 4px}\n.pps-help{font-size:13px;line-height:1.6;color:#8f867c;margin:16px 2px}\n.pps-clock{font:600 54px/1.1 ui-monospace,Menlo,monospace;text-align:center;color:#fff;margin:18px 0 4px;font-variant-numeric:tabular-nums}\n.pps-clock2{text-align:center;color:#a39a91;font-size:14px;margin-bottom:16px}\n/* B207T 粉絲視角優化 */\n.tkb-list+.tkb-share{margin-top:14px}\n.tkb-row .tkb-chips{padding-right:64px}\n.tkb-bar{background:rgba(8,8,8,.94)!important;-webkit-backdrop-filter:saturate(1.4) blur(16px)!important;backdrop-filter:saturate(1.4) blur(16px)!important}\n.tkb-bar.la-bar,.tk-layer .tk-bar{z-index:50!important;background:#080808!important}\n.tk-layer .tk-bar .tk-back{position:relative}\n.tk-layer .tk-bar .tk-back::after{content:'';position:absolute;top:-12px;right:-12px;bottom:-12px;left:-12px}\n.tk-layer .la-upd,.tk-layer .la-upd-pn,.tk-layer .la-upd-t{position:relative;z-index:0}\n.tkb-row .more{width:auto;padding:0 6px 0 8px;font:500 13px/1 -apple-system,sans-serif;color:#b8ad9f;display:flex;align-items:center;gap:2px;white-space:nowrap}\n.tk-ferr{font-size:13px;color:#e6a3a3;margin:6px 2px 0}.tkb-in+.tk-ferr{margin:-2px 2px 8px}\n.tkb-qty .one{display:inline-grid;place-items:center;min-width:64px;height:40px;padding:0 14px;border:1px solid #ffffff1c;border-radius:12px;background:#121011;font-size:16px;color:#f3eee6}\n.tk-in.err{border-color:#e08a8a!important;box-shadow:0 0 0 1px rgba(224,138,138,.35)}\n/* B204T 全票種共享・購票須知 */\n.tkb-share{margin:0 0 12px;padding:11px 13px;border:1px dashed rgba(229,190,125,.3);border-radius:14px;background:#0f0d0e}\n.tkb-share b{display:block;font-size:12px;font-weight:600;letter-spacing:.12em;color:var(--g);margin-bottom:5px}\n.tkb-share span{display:block;font-size:14px;line-height:1.6;color:#d9cfc2}\n.tkb-lk{display:inline;border:0;background:none;padding:0;margin:0;font:inherit;color:var(--g);text-decoration:underline;text-underline-offset:3px;cursor:pointer}\n.tkb-terms h3{margin:4px 0 6px;font-size:20px;color:#f3eee6}\n.tkb-terms .pt{font-size:15px;font-weight:600;color:#d9d1c7;margin:16px 0 6px}\n.tkb-terms ul{margin:0;padding-left:18px}\n.tkb-terms li{font-size:14px;line-height:1.65;color:#cfc5b9;margin:3px 0}\n.tkb-terms li b{color:#f3eee6}\n.tkb-terms .nt{font-size:13px;color:#8f867c;margin-top:14px}\n/* B203T 字級：對齊 iOS 標準（內文17／次要15／說明13／最小12），只加覆寫不改原規則 */\n.tkb-bar .c{font-size:13px!important}\n.tkb-mine{font-size:15px!important}\n.tkb-mine b{font-size:12px;min-width:20px;height:20px;border-radius:10px}\n.tkb-sum{padding:12px;gap:4px}\n.tkb-sum>div{flex-direction:column;align-items:flex-start;gap:5px}\n.tkb-sum .bi{width:18px;height:18px}\n.tkb-sum b{font-size:14.5px}\n.tkb-sum span{font-size:12px}\n.tkb-sec{font-size:15px}\n.tkb-sec2{font-size:12px}\n.tkb-row .nm{font-size:17px}\n.tkb-row .lim{font-size:10px}\n.tkb-row .meta{font-size:13px}\n.tkb-row em{font-size:13px}\n.tkb-chips span{font-size:12px;padding:5px 8px}\n.tkb-row .pr{font-size:20px}\n.tkb-fine{font-size:13px;color:#a39a91}\n.tkb-foot .fx span{font-size:13px}\n.tkb-foot .fx b{font-size:22px}\n.tkb-foot .fx b.dim{font-size:16px}\n.tkb-cta{font-size:17px}\n.tkb-cta i{font-size:19px}\n.tkb-ev p{font-size:15px}\n.tkb-qty .row span{font-size:14px}\n.tkb-seat,.tkb-mail,.tkb-okinfo{font-size:14px}\n.tkb-total span{font-size:16px}\n.tkb-sh li{font-size:16px}\n.tkb-sh .nt{font-size:13px}\n.tkb-sh .pt{font-size:15px}\n.tkb-sh .hd span{font-size:13px}\n.tkb-hero-tx .g{font-size:11px}\n.tkb-pre{padding:18px 4px 6px;border-bottom:1px solid var(--line)}.tkb-pre .dt{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap}.tkb-pre .dt b{font:400 clamp(44px,13vw,56px)/1 var(--shop-serif,Georgia,serif);color:var(--g2);letter-spacing:.01em}.tkb-pre .dt span{font:600 clamp(18px,5vw,21px)/1.2 -apple-system,\"PingFang TC\",sans-serif;color:#f3eee6;letter-spacing:.04em}.tkb-pre .dt span i{display:inline-block;width:1px;height:14px;background:#d8cbb8;opacity:.6;margin:0 10px;vertical-align:-1px}.tkb-pre .vn{display:flex;align-items:center;gap:8px;margin-top:10px;font:500 clamp(17px,4.8vw,20px)/1.3 -apple-system,\"PingFang TC\",sans-serif;color:#e9e0d0}.tkb-pre .vn svg{width:18px;height:18px;flex:none;opacity:.85}\n.tkb-ok p{font-size:15px}\n/* 價格用等高數字：Cormorant 預設舊式數字會讓 NT$30 看起來像 NT$3o */\n.tkb-row .pr,.tkb-foot .fx b,.tkb-total b,.tkb-sh .hd em,.tkb-tkt .no b{font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1}\n@media (max-width:359px){.tkb{--tkp:16px}.tkb-sum .bi,.tkb-row .lim{display:none}.tkb-sum{padding:10px 8px}.tkb-sum b{font-size:12px}.tkb-sum{grid-template-columns:1fr 1fr 1fr}.tkb-row{grid-template-columns:42px 1fr auto;gap:10px;padding:12px 12px 10px}.tkb-row .ib{width:42px;height:42px}.tkb-row .nm{font-size:15px}.tkb-ev{grid-template-columns:88px 1fr}.tkb-ev .po{width:88px;height:112px}.tkb-cta{padding:0 16px}}\n@media (max-width:359px){.tkb-sum b{font-size:13px}.tkb-sum span{font-size:11px}.tkb-row .nm{font-size:16px}.tkb-row .pr{font-size:18px}.tkb-chips span{font-size:11px;padding:5px 7px}.tkb-cta{font-size:16px}.tkb-qty .row span{font-size:12.5px}.tkb-foot .fx b{font-size:20px}}\n"; document.head.appendChild(st); })();
  document.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target && e.target.getAttribute && e.target.getAttribute("role") === "radio" && e.target.hasAttribute("data-act")) { e.preventDefault(); e.target.click(); } });
  function onClick(e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"), id = b.getAttribute("data-id");
    if (act === "noop") return;
    if (act === "merch-success-sound") { e.stopPropagation(); merchSuccessSound(); return; }
    if (act === "back") return back();
    if (act === "n14-refresh") return n14Refresh(b);
    if (act === "profile") return acctOpen();
    if (act === "open-wallet") { S.tab = "up"; return openLayer("wallet"); }
    if (act === "open-now") { e.stopPropagation(); var nm = nextMine(); if (nm) openLayer("pass", { sel: nm.id }); else openLayer("wallet"); return; }   // B412T（CÉON 11/03）：從 SHOP 直接開票券，返回就回 SHOP（底下不再墊一層「我的票」，不用按兩次）
    if (act === "open-buy") { e.stopPropagation(); S.buyEv = b.getAttribute("data-ev") || S.buyEv || null; S.buySel = null; S.pre = {}; 
      /* B424T（CÉON 11/05）：固定先看活動購票頁。原本只有資料載完才直接結帳，所以這頁時有時無 */
      return openLayer("buy", { front: true }); }
    if (act === "tier-sel") { var tk = b.getAttribute("data-tier"); S.buySel = S.buySel === tk && !is14(buyEv()) ? null : tk; hap(8); renderLayer("buy"); return; }
    if (act === "tier-info") { e.stopPropagation(); return tierDetailSheet(b.getAttribute("data-tier")); }
    if (act === "buy-go") { var bev = buyEv(); if (!bev || !S.buySel) return; return seatGate(bev, function () { createOrder(bev.id, S.buySel); if (isSolo(bev)) { S.buy.mb = !!S.pre.mb; S.buy.mh = !!S.pre.mh; S.buy.mq = S.pre.mq || 1; mEnsure(bev.id, function () { var L = layerEl("checkout"), box = L && L.querySelector("#tkm-pre"); if (box && S.buy && S.buy.evId === bev.id) box.outerHTML = mPreRows(bev); }); } var goL = openLayer("checkout", seatEv(bev) ? { hold: true } : null); if (seatEv(bev)) seatOpen(); return goL; /* B500T：直接進座位圖 */ }); }
    if (act === "pre-m") return preMToggle(b.getAttribute("data-k"));
    if (act === "pre-mq") { var qev = buyEv(); if (!qev) return; S.pre.mq = Math.max(1, Math.min(mQ(qev.id, S.pre) + Number(b.getAttribute("data-d") || 0), mQMax(qev.id, S.pre))); hap(6); return preMToggle(""); }
    if (act === "seat-view") { e.stopPropagation(); var sve = b.getAttribute("data-ev"); seatView(sve ? eventById(sve) : buyEv()); return; }   /* B577T；SV1：SHOP 卡片售完時帶 data-ev 直接開座位圖 */
    if (act === "buy-remind") { evReload();   /* B575T：不再跳登入，只重抓一次 */   /* B563T：按「尚未開賣」也重抓一次，開賣了下面那頁就會變 */ return; }
    if (act === "n14-gift") return n14Gallery();
    if (act === "c14-open") return o14Open(null);
    if (act === "o14-tier") return o14Tap(b.getAttribute("data-tier"));
    if (act === "o14-perks") return o14Perks();
    if (act === "o14-3d") return v3dOpen();
    if (act === "o14-choose") return o14Up();
    if (act === "o14-terms") return o14Terms();
    if (act === "n14-release-check" && o14On()) {
      var released = S.buy;
      if (released.n14Releasing || !released.n14ReleaseNote) return;
      released.n14Releasing = released.n14RefreshingHold = true;
      o14Sync(true);
      var before = n14Reads.serial;
      evReload().then(function () {
        if (n14Reads.events > before && !n14EvState()) { released.n14ReleaseNote = ""; n14Review(released); }
        finishRefresh();
      }, finishRefresh);
      function finishRefresh() {
        released.n14Releasing = released.n14RefreshingHold = false;
        if (S.buy === released && o14Top()) o14Sync(true);
      }
      return;
    }
    if (act === "r14-ver") return r14Ver(b.getAttribute("data-v"));
    if (act === "o14-login") return seatGate(buyEv(), function () { n14ResumeCheckout(); });
    if (act === "co-pay") { return startPayment(); }
    if (act === "co-terms") return coTermsTap();
    if (act === "co-rules") return coRules();
    if (act === "co-agree") return coAgreeTap();
    if (act === "co-who") return coWhoOpen();
    if (act === "co-seat") return seatOpen();
    if (act === "co-pp") { var r0 = coPPToggle(); if (S.buy && S.buy.pp && seatsOf(S.buy).length > 1) { S.buy.seats = S.buy.seats.slice(0, 1); if (S.buy.seatNames) S.buy.seatNames = S.buy.seatNames.slice(0, 1); seatSync(S.buy.evId); toast(sxEN() ? "The photo add-on is for one ticket, so only " + (S.buy.seatNames || S.buy.seats)[0] + " was kept." : "合照加購限 1 張票，已留下 " + (S.buy.seatNames || S.buy.seats)[0]); } if (S.buy && S.buy.pp && S.buy.tq > 1) { S.buy.tq = 1; coTQ(0); } else coTQ(0); return r0; }
    if (act === "co-tq") return coTQ(Number(b.getAttribute("data-d") || 0));
    if (act === "co-m") return coMToggle(b.getAttribute("data-k"));
    if (act === "m-open") { e.stopPropagation(); if (S.mx) S.mx.only = null; return mOpen(b.getAttribute("data-ev")); }
    if (act === "m-open-k") { e.stopPropagation(); var mev = b.getAttribute("data-ev"), mk = b.getAttribute("data-k"); mOpen(mev); if (S.mx && S.mx.evId === mev && !mOwned(mev, mk)) { if (S.mx.only !== mk) S.mx.mq = 1; ["b", "h", "s"].forEach(function (x) { S.mx["m" + x] = x === mk; }); S.mx.only = mk; S.mx.err = ""; S.mx.bad = ""; mSheet(); } return; }   // B380T：換商品時數量回到 1，不帶上一個商品的數量   // B361T：SHOP 點哪個周邊就先選好哪個；B379T：購買頁只顯示這一個（組合已含海報組，不再並列）
    if (act === "n14-confirm-received") return n14ConfirmReceived(b);
    if (act === "n14-reconcile-check") { var d = n14WalletDelivery(); return d ? n14CheckSent(d.pin.evId) : renderLayer("wallet"); }
    if (act === "done-wallet") return landOn(function () { S.tab = "up"; openLayer("wallet"); });
    if (act === "done-close") return landOn(function () {});
    if (act === "n14-retry") return n14DeclinedBack();
    if (act === "n14-check" && o14On()) return n14CheckSent(S.buy.evId);
    if (act === "done-repoll") return doneAgain();   // B359T
    if (act === "wtab") { e.stopPropagation(); S.walletMerch = b.getAttribute("data-w") === "m"; return renderLayer("wallet"); }   // B359T：我的票：票券／周邊訂單
    if (act === "open-merch") return openLayer("merch");
    if (act === "open-detail") return openLayer("detail", { key: b.getAttribute("data-key") });
    if (act === "open-pass") return openLayer("pass", { sel: id });
    if (act === "a-mx") { e.stopPropagation(); S.awOpen = S.awOpen || {}; var ak = b.getAttribute("data-key"); S.awOpen[ak] = !S.awOpen[ak]; return renderLayer("wallet"); }
    if (act === "m-code") { e.stopPropagation(); if (id) openLayer("mcode", { no: id }); return; }
    if (act === "pass-step") return passStep(Number(b.getAttribute("data-d") || 0));
    if (act === "v2-zoom") { e.stopPropagation(); if (id) qrOpen(id); return; }   // B555T：同一頁滑上來，不再開新頁
    if (act === "v2-step") return v2Step(Number(b.getAttribute("data-d") || 0));
    if (act === "sum-step") { if (S.sum) { S.sum.ti = (Number(S.sum.ti) || 0) + Number(b.getAttribute("data-d") || 0); hap(6); renderLayer("bought"); } return; }
    if (act === "pass-jump") { if (id && id !== S.sel) { ++n14PassStep; S.sel = id; hap(6); renderLayer("pass"); n14PassTop(1); } return; }
    if (act === "sum-tickets") return sumGo("t");
    if (act === "sum-merch") return sumGo("m");
    if (act === "sum-shop") { goShop(); back(); return; }
    if (act === "sum-rebuy") { var rid = S.sum && S.sum.evId; if (rid && S.sum.n14Ids && S.sum.n14OrderNo &&
          S.sum.n14OrderNo === (lastOrder(rid) || {}).no && S.layers[S.layers.length - 1] === "bought") {
          n14ClearSent(S.sum.n14OrderNo);
        }
        if (rid) landOn(function () { goShop(); buyConfirm(rid); }); return; }
    if (act === "sum-recheck") { sumWatch(true); return; }
    if (act === "open-mine-pass") { e.stopPropagation(); var mt = ticketById(id); if (mt && is14(mt.eventId) && !S.layers.length) S.walletMerch = false; openLayer("pass", { sel: awUse() && mt && !is14(mt.eventId) ? (awLive(mt.eventId)[0] || mt).id : id }); return; }   // B359T：SHOP「我的票」→ 票券頁 → B413T（CÉON 11/03）：返回直接回 SHOP，底下不墊「我的票」
    if (act === "open-wallet-merch") { e.stopPropagation(); return openLayer("wallet", { merch: true }); }
    if (act === "tab") { S.tab = b.getAttribute("data-tab"); renderLayer("wallet"); return; }
    if (act === "eremind") { e.stopPropagation(); var ev = eventById(b.getAttribute("data-ev")); preLogin(ev || { id: b.getAttribute("data-ev") }); return; }
    if (act === "mremind") { e.stopPropagation(); setRemind("merch-" + b.getAttribute("data-key")); renderLayer("merch"); renderLayer("detail"); return; }
    if (act === "mbuy") { e.stopPropagation(); return merchBuy(b.getAttribute("data-key")); }
    if (act === "shop-buy") { e.stopPropagation(); return cxOpen(); }
    if (act === "cxl-pack") { e.stopPropagation(); return cxOpenPack(); }
    if (act === "cx-recheck") { e.stopPropagation(); return cxReturn(); }   // B416T
    if (act === "shop-letters") { e.stopPropagation(); return openLayer("dcl"); }   // B374T：SHOP 點信 → 直接開信；返回回到 SHOP（不再先墊一層周邊列表）
    if (act === "cxl-letters") { e.stopPropagation(); return openLayer("dcl"); }
    if (act === "cxd-go") { e.stopPropagation(); if (!cxCanBuy(cxItem())) return; CX.pre = meFill(CX.f, { name: "name", phone: "phone", postal: "postal", addr: "addr" }) > 0; var mc0 = meGet().country; if (mc0 && !CX.pre0 && cxCountries().some(function (c) { return c[0] === mc0; })) CX.f.country = mc0; CX.pre0 = 1; return openLayer("cxc"); }   // B387T：帶入別頁填過的資料
    if (act === "pick-tier") { e.stopPropagation(); return tierSheet(b.getAttribute("data-ev")); } if(act==="buytier"){ e.stopPropagation(); var _ev=b.getAttribute("data-ev"), _tier=b.getAttribute("data-tier"); S.tierEv=_ev; buyConfirm(_ev,"meet",_tier); return; }
    if (act === "buy") { e.stopPropagation(); return buyConfirm(b.getAttribute("data-ev")); }
    if (act === "buy-pp") { e.stopPropagation(); return buyConfirm(b.getAttribute("data-ev"), "pp"); }
    if (act === "rebuy") { return buyConfirm(b.getAttribute("data-ev")); }
    if (act === "add") { e.stopPropagation(); return addSheet(); }
    if (act === "photo-qr") return photoQrSheet();
    if (act === "refresh-ticket") { loadMine(true).then(function () { renderLayer("pass"); toast(refreshTx()); }); return; }
    if (act === "rules") return rulesSheet();
    if (act === "buy-terms") return buyTermsSheet();
    if (act === "menu") return walletMenu();
    if (act === "pps-undo") return ppsUndo();
    if (act === "pps-manual") return ppsManual();
    if (act === "pps-clock") return ppsClock();
    if (act === "pps-cam") return ppsCamStart();
    if (act === "pps-logout") { if (!window.confirm("登出工作人員？（未上傳的紀錄會保留在這支手機）")) return; lsSet("tk:staffKey", null); ppsStop(); back(); toast("已登出工作人員"); return; }
    if (act === "transfer") return transferConfirm();
    if (act === "show-transfer") { var tr0 = S.transfer && S.transfer.ticketId === S.sel && S.transfer.exp > Date.now() ? S.transfer : trStore(S.sel); if (tr0) { S.transfer = tr0; openTransferSheet(); } else startTransfer(S.sel); return; }   /* B563T：連結還沒到期就再顯示同一個（重開 App、同時轉好幾張也一樣）；過期或沒有才產生新的 */
    if (act === "cancel-transfer") return cancelTransfer(S.sel, b);
    if (act === "mine-retry") { e.stopPropagation(); b.disabled = true; loadMine(true).then(function () { render(); if (S.stale) toast(sxEN() ? "Still can’t connect. Please try again in a moment." : "還是連不上，請稍後再試。"); }); return; }   /* B563T：連不上時的「重試」 */
    if (act === "ics") return downloadICS();
    if (act === "map") return openMap();
    if (act === "share-ev") { var ce = curEv(); if (navigator.share && ce) navigator.share({ title: ce.name, text: (ce.name || "") + " · " + md(ce.startAt) + " " + hm(ce.startAt) + " · " + (ce.venue || ""), url: location.origin + "/" }).catch(function () {}); else toast("這個瀏覽器不支援分享"); return; }
    if (act === "share") { var it = merchItems().filter(function (x) { return x.key === S.detail; })[0]; if (navigator.share) navigator.share({ title: "THE SKY COLLECTION", text: "我的收藏：" + (it ? it.name : ""), url: location.origin + "/" }).catch(function () {}); else toast("這個瀏覽器不支援分享"); return; }
    if (act === "goto") return navTo(b.getAttribute("data-go"));
    if (act === "order") return orderSheet(b.getAttribute("data-key"));
    if (act === "otp") return sendOtp();
    if (act === "login") return doLogin();
  }
  // A sign-out removes private local state, never a bank authorization.
  // Keep status lookup and deliberate sign-out separate, even on a shared phone.
  function n14ExitPending() {
    return n14CurrentSession() && n14Pending("meet-20270214") || null;
  }
  function n14CheckBeforeExit() {
    if (!n14ExitPending()) return false;
    goShop(); n14CheckSent("meet-20270214"); return true;
  }
  function n14WarnExit() {
    var u = n14ExitPending();
    if (!u) return false;
    var generation = n14Reads.account, start = Date.now(), owner = S.session, trade = u.no, paid = !!u.confirmed;
    sheet('<h3>' + (u.confirmed ? o14L("已付款，請先核對票券", "Paid. Check your tickets first") :
      o14L("上筆付款還在確認", "Payment still pending")) + '</h3>' +
      '<p class="tk-hint" style="font-size:17px!important;line-height:1.55">' +
      o14L("登出會清除這支手機的查單提醒，無法取消交易。請勿換裝置重付。",
           "Signing out clears the reminder on this phone. It won’t cancel payment. Don’t pay again on another device.") +
      '</p><div class="tk-menu" style="margin-top:14px">' +
      '<button type="button" data-n14-review>' + o14L("查詢付款結果", "Check payment") + '</button>' +
      '<button type="button" data-sact="close">' + o14L("先不登出", "Stay signed in") + '</button>' +
      '<button type="button" class="danger" data-n14-exit>' + o14L("仍要登出", "Sign out anyway") + '</button></div>');
    var revision = sheetRevision;
    function current() {
      if (sheetRevision !== revision) return false;
      if (!n14Account(owner, generation) || !n14CurrentSession()) { closeSheet(); return false; }
      var pending = n14ExitPending();
      if (pending && (pending.no !== trade || !!pending.confirmed !== paid)) { n14WarnExit(); return false; }
      return true;
    }
    sheetEl.querySelector("[data-n14-review]").onclick = function () {
      if (!current()) return;
      closeSheet(); if (!n14CheckBeforeExit()) openLayer("wallet");
    };
    sheetEl.querySelector("[data-n14-exit]").onclick = function () {
      if (Date.now() - start >= 500 && current()) n14ExitTicket();
    };
    return true;
  }
  function n14ExitTicket() {
    try { var lf = document.querySelector(".dcl-f"); if (lf && lf.contentWindow && lf.contentWindow.dcClearLocal) lf.contentWindow.dcClearLocal(); } catch (e) {}   /* B563T：寫信頁還開著 → 先請它把草稿清掉（要在關掉那一頁之前） */
    clearSession(); S.email = ""; S.morders = []; S.photopass = []; lsSet(K.email, null); lsSet("tk:loggedout", "1"); closeSheet(); closeAll();
    logoutWipe();   /* B563T：頁面都關掉之後，再清這支手機記住的個人資料和寫信草稿 */
    render(); toast("已登出票務");
  }
  function sheetAct2(a, el) {
    if (a === "unpaid-retry") { var ur = S.unpaid; if (ur) unpaidRetry(ur); return; }   // B379T
    if (a === "unpaid-cancel") { var uc = S.unpaid; S.unpaid = null; unpaidRelease(uc); closeSheet(); closeAll(); return; }
    if (a === "paid-yes") { var pg = S.paying; S.paying = null; closeSheet(); if (pg) awaitPurchase(pg.evId, pg.kind); return; }
    if (a === "paid-no") { var pn = S.paying, lo = pn && lastOrder(pn.evId), cz = lo && !C.demo ? apiT("/ticket/order/cancel", { no: lo.no, email: lo.email }).catch(function () {}) : Promise.resolve(); S.paying = null; try { localStorage.removeItem("tk:paying"); } catch (e) {} closeSheet();
      /* B518T（T3）：結帳頁還在下面 → 重畫，付款鈕不留在轉圈；保留已經取消，把畫面上的座位重新選回來（等取消回來再選），再按付款才不會跳「選位時間到了」 */
      if (pn && pn.kind !== "pp" && S.layers.indexOf("checkout") >= 0 && S.buy && S.buy.evId === pn.evId) { var pb0 = S.buy; renderLayer("checkout");
        if (seatsOf(pb0).length) cz.then(function () { if (S.buy === pb0 && S.layers.indexOf("checkout") >= 0 && !S.paying) { seatSync(pn.evId); seatKeep(pn.evId); } }); }
      return; }   // B363T：還沒付／取消 → 立刻把名額讓給下一位
    if (a === "m-recheck") return mAwait();
    if (a === "m-t" || a === "m-mode" || a === "m-pay" || a === "m-mq") return mSheetAct(a, el);
    if (a === "tier-pick") { S.buySel = S.detailTier; closeSheet(); hap(8); renderLayer("buy"); return; }
    if (a === "showmail") { toast(S.email); return; }
    if (a === "logout") {
      if (!S.whoSkip) return whoFlush(function (ok) { S.whoSkip = true; if (ok) { sheetAct2(a, el); S.whoSkip = false; return; } toast(o14L("姓名、手機還沒存進帳號（連不上網路）。再按一次就直接登出。", "Your name and phone are not saved yet (no connection). Tap again to sign out anyway.")); setTimeout(function () { S.whoSkip = false; }, 8000); });
      S.whoSkip = false;
      if (!n14WarnExit()) n14ExitTicket();
      return; }
    if (a === "m-orders") { closeSheet(); openLayer("wallet", { merch: true }); return; }
    if (a === "openwallet") { closeSheet(); openLayer("wallet"); return; }
    if (a === "add-open") { closeSheet(); setTimeout(function () { addSheet(); }, 220); return; }
    if (a === "refresh") { closeSheet(); loadMine(true).then(function () { S.layers.forEach(renderLayer); render(); toast(refreshTx()); }); return; }
    if (a === "rules") { rulesSheet(); return; }
    if (a === "buy-terms") { buyTermsSheet(); return; }
    if (a === "ppstaff") { openStaff(); return; }
    if (a === "ppkey-save") { ppsKeySave(); return; }
    if (a === "transfer-go") { closeSheet(); startTransfer(S.sel); return; }
    if (a.indexOf("tier:") === 0) { closeSheet(); buyConfirm(S.tierEv, "meet", a.slice(5)); return; }
    if (a === "otp-send") { buyOtpSend(); return; }
    if (a === "otp-resend") { buyOtpSend(); return; }
    if (a === "pay") { if (nickOk()) payNow(); return; }
    if (a === "pay-email") { buyPayEmail(false); return; }
    if (a === "em-keep") { buyPayEmail(true); return; }
    if (a === "em-fix") { var fe = $("#tk-bem"); if (fe && S.buy && S.buy.sug) fe.value = S.buy.sug; buyPayEmail(true); return; }
    if (a === "claim-verify") { claimVerify(); return; }
    if (a === "claim-resend") { claimSend(false); return; }
    if (a === "pay-verify") { buyVerifyPay(); return; }
    if (a === "see-ticket") { closeSheet(); var tt = S.buy && ticketsFor(S.buy.evId)[0]; if (tt) openLayer("pass", { sel: tt.id }); return; }
    if (a === "give") { closeSheet(); var tg = S.buy && ticketsFor(S.buy.evId)[0]; if (tg) { openLayer("pass", { sel: tg.id }); setTimeout(function () { S.sel = tg.id; transferConfirm(); }, 200); } return; }
    if (a === "repoll") { var el = sheetEl && sheetEl.querySelector('[data-sact="repoll"]'); var ev = el && el.getAttribute("data-ev"), kd = el && el.getAttribute("data-kind"); if (ev) { closeSheet(); awaitPurchase(ev, kd); } return; }
    if (a === "tomerch") { closeSheet(); closeAll(); var nb = $(C.merchNavSel); if (nb) nb.click(); refresh(true); setTimeout(function () { openLayer("wallet"); }, 120); return; }
    return sheetAct(a, el);   /* B563T：把按鈕帶過去（取消轉讓送出中要鎖住） */
  }

  /* ---------- 倒數：每 20 秒更新數字，時間到自動解鎖 QR ---------- */
  function tick() {
    if(body && S.coverClock !== coverClockKey()) render();
    document.querySelectorAll("[data-cd]").forEach(function (el) {
      var to = Number(el.getAttribute("data-cd")), p = parts(to - Date.now()), bs = el.querySelectorAll("b");
      if (bs.length === 3) { bs[0].textContent = p.d; bs[1].textContent = p.h; bs[2].textContent = p.m; }
      if (to <= Date.now() && el.classList.contains("tk-lcd")) { loadMine(true).then(function(){renderLayer("pass");}); }
    });
  }

  /* ---------- 啟動 ---------- */
  function boot() {
    evCache(); mineCache(); mount(); render();   /* B563T：上次存的票先放回來 */
    var host = $(C.mount);
    if (host) {
      var mo = new MutationObserver(function () { if (host.classList.contains("active")) refresh(false); });
      mo.observe(host, { attributes: true, attributeFilter: ["class"] });
      if (host.classList.contains("active")) refresh(false); else loadEvents().then(function () { render(); });   // B454T：還沒進 SHOP 就先抓好
    } else refresh(false);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && S.session) loadMine(true).then(function () { render(); }); });
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") evReload(); });   /* B563T：回到 App 就重抓活動（沒登入也抓） */
    window.addEventListener("online", function () {
      if (!document.hidden && (S.evFail || S.stale)) refresh(true);
    });
    /* B354T：從綠界回到 App（主畫面 App 的綠界頁是另一層，關掉後網址沒有 ?tkbought）→ 問一次付款完成了沒 */
    function resumePaying() {
      if (/[?&](tkbought|tkphoto|tkmerch|dcback|dcopen)=/.test(BOOT_QS) || S.paying) return;
      /* B521T（CÉON 11/12：去付卡包沒付，回來卻跳到買票頁）：手機裡可能同時留著好幾種「剛去付款」的紀錄，回來只接「最後一次去付的那一種」 */
      var nw = payNewest(); if (nw === "cx" || nw === "dc") return;
      var merchPending = mPending();
      if (merchPending && merchPending.no && nw !== "tk") {
        if (S.merchResumed === merchPending.no || (sheetEl && sheetEl.classList.contains("show"))) return;
        S.merchResumed = merchPending.no; reopenBuy("merch", merchPending.evId); mAwait(); return;   // B386T：先回到周邊購買頁
      }
      var pg = null; try { pg = JSON.parse(localStorage.getItem("tk:paying") || "null"); } catch (e) {}
      if (!pg || !pg.evId) return;
      if (Date.now() - (pg.t || 0) > 30 * 60e3) { try { localStorage.removeItem("tk:paying"); } catch (e) {} return; }
      var pendingBank = document.querySelector("#p14-ov[data-n14-bank]");
      if (pendingBank && pendingBank.__blocked && pendingBank.__blocked()) return;
      S.paying = pg; S.payGone = true;
      var lo0 = lastOrder(pg.evId); if (pg.kind !== "pp" && lo0 && !C.demo) payCover(true);   // B433T：先等後台回覆，不先回結帳頁
      if (is14(pg.evId) && pg.kind !== "pp" && !C.demo) {
        n14LeaveBank(); S.paying = null;
        if (pg.no && (!lo0 || pg.no !== lo0.no)) return n14ReturnToWallet();
        return awaitPurchase(pg.evId, "meet", pg.t);
      }
      var askPaid = function () { if (!S.paying) return; if (pg.kind !== "pp") { reopenBuy("ticket", pg.evId, lo0 && lo0.tier, lo0 && lo0.mc, lo0 && lo0.mq); coUnbusy(pg.evId); } payCover(false); sheet('<div class="tk-big"><div class="ic">' + IC_CARD + '</div><div class="tk-eyebrow">Payment</div><h3>剛剛的付款完成了嗎？</h3><div class="tk-hint">綠界如果已經顯示「付款成功」，按下面查看你的票（還沒登入的話會請你輸入信箱收到的驗證碼）。</div>' + holdHTML(pg.t || Date.now()) + '</div><button class="tk-btn p" data-sact="paid-yes">已付款，查看我的票</button><button class="tk-btn g" data-sact="paid-no">還沒付／取消</button>'); S.payAsk = sheetRevision;   /* B563T */ };
      /* B359T：有這筆訂單編號就先問後台；確認已付款就直接進確認／我的票，不用再問「付款完成了嗎」 */
      if (!C.demo && lastOrder(pg.evId)) { orderStatus(pg.evId).then(function (os) { if (S.paying !== pg) return; if (os && os.paid) { S.paying = null; try { localStorage.removeItem("tk:paying"); } catch (e) {} closeSheet(); return awaitPurchase(pg.evId, pg.kind); }
          if (os && os.paid === false) { var lo2 = lastOrder(pg.evId); S.paying = null; return confirmPaid({ kind: "ticket", evId: pg.evId, startMs: pg.t || Date.now(), no: lo2 && lo2.no, email: lo2 && lo2.email, tier: lo2 && lo2.tier || "", mc: lo2 && lo2.mc || "", mq: lo2 && lo2.mq || 0, qty: lo2 && lo2.tq || 1, amt: lo2 && lo2.amt || 0 }, function () { awaitPurchase(pg.evId, pg.kind); }); }   // B379T → B401T：先等後台確認
          askPaid(); }); return; }
      askPaid();
    }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") setTimeout(resumePaying, 400); });
    window.addEventListener("pageshow", function (e) { if (e.persisted) setTimeout(resumePaying, 400); });
    setTimeout(resumePaying, document.documentElement.classList.contains("tk-resume") ? 300 : 1500);   // B386T：剛從綠界回來就馬上處理
    setInterval(tick, 20000);
    setTimeout(unBack, 2200);   /* B638T */
    setTimeout(cxResume, 1700); // Reopening the same app after leaving the payment page.
    var m = /[?&]transfer=([A-Za-z0-9]+)/.exec(location.search);
    if (m) { var nb = $(C.merchNavSel); if (nb) setTimeout(function () { nb.click(); }, 300); handleIncoming(m[1]); }
    document.addEventListener("visibilitychange", function () { if (document.visibilityState !== "visible") stopScan(); });
    if (/[?&]mytickets=1(?:&|$)/.test(location.search)) {   /* B638T：門票信的「打開我的票」用這個網址 */
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
      var nb5 = $(C.merchNavSel); if (nb5) nb5.click(); setTimeout(function () { S.walletMerch = false; S.tab = "up"; openLayer("wallet"); }, 60);
    }
    if (/[?&]tkbought=shop(?:&|$)/.test(location.search)) {
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
      var nb3 = $(C.merchNavSel); if (nb3) setTimeout(function () { nb3.click(); }, 300);
      setTimeout(cxReturn, 700);
      if (unlockCreds() || lsGet(K.sess)) refresh(false);
      return;
    }
    var dret = /[?&](dcback=[A-Z0-9]+|dcopen=1)/.test(location.search), dpay = null;   // B503T：讀完／回信通知信的按鈕帶 dcopen=1   // B501T：寫信付款回來（或主畫面 App 從頭打開、30 分鐘內去付過款）→ 回到信箋，信箋自己問後台付款結果
    try { dpay = JSON.parse(lsGet("dc:paying") || "null"); } catch (e) {}
    if (dret || (dpay && dpay.o && Date.now() - (dpay.t || 0) < 30 * 60e3)) {
      if (dret) try { var dUrl = new URL(location.href); if (dUrl.searchParams.get("dcopen")) S.dcGo = "mine"; dUrl.searchParams.delete("dcback"); dUrl.searchParams.delete("dcopen"); history.replaceState(null, "", dUrl.pathname + dUrl.search + dUrl.hash); } catch (e) {}
      var dnav = $(C.merchNavSel); if (dnav) dnav.click();
      setTimeout(function () { openLayer("dcl"); }, 60);
      if (lsGet(K.sess)) refresh(false);
      return;
    }
    var mreturn = /[?&]tkmerch=([a-z0-9-]+)/.exec(location.search);
    if (mreturn) {
      try { var cleanUrl = new URL(location.href); cleanUrl.searchParams.delete("tkmerch"); history.replaceState(null, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash); } catch (e) {}
      var mnav = $(C.merchNavSel); if (mnav) mnav.click();
      var pendingMerch = mPending();
      if (pendingMerch && pendingMerch.evId === mreturn[1]) mAwait(); else mRecover();
      return;
    }
    var mbuy = /[?&]tkbought=([a-z0-9-]+)/.exec(location.search), mpho = /[?&]tkphoto=([a-z0-9-]+)/.exec(location.search);
    if (mbuy || mpho) {
      if (mbuy) S.payGone = true;   /* B527T：從綠界「返回商店」回來＝剛建過付款（英文版倒數那行先留著位置） */
      try { history.replaceState(null, "", location.pathname + (C.demo ? "?tkdemo=1" : "")); } catch (e) {}
      var nb2 = $(C.merchNavSel); if (nb2) setTimeout(function () { nb2.click(); }, 300);
      if (mbuy && mPending() && mPending().evId === mbuy[1]) { ensureSession().then(function () { render(); setTimeout(mAwait, 500); }); return; }
      var pe = (mbuy ? mbuy[1] : mpho[1]), pk = mbuy ? "meet" : "pp";
      ensureSession().then(function () { render(); setTimeout(function () { awaitPurchase(pe, pk); }, 500); });
      return;
    }
    // demo 測試：直接當成「已登入・已有一張票」，PhotoPass／轉讓／相機一次點得到（?tkdemo=1&anon=1 可看未登入樣子）
    if (C.demo && !/[?&]anon=1/.test(location.search)) { S.session = "demo-auto"; S.email = "you@demo"; refresh(true); return; }
    if (unlockCreds() || lsGet(K.sess)) refresh(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
/* 12/04 mb7：返回鍵「滑動中按不到」。
   原因：返回列在捲動區裡面，iPhone 畫面還在滑的時候第一下只會讓畫面停住。
   做法：在捲動區「外面」放一塊透明的按鈕蓋在左上角，按到就轉給底下那顆返回鍵（或底下原本的東西）。
   只有最上面那一層有返回鍵時才出現；畫面長相完全不變。 */
(function () {
  var px = null, raf = 0;
  function topBack() {
    var ls = document.querySelectorAll("#tk-layers .tk-layer.in");
    for (var i = ls.length - 1; i >= 0; i--) {
      var l = ls[i];
      if (l.classList.contains("hold") || l.classList.contains("out")) continue;
      return l.querySelector(".tk-bar .tk-back:not([disabled])");
    }
    return null;
  }
  function sync() {
    raf = 0;
    if (!px) return;
    var b = topBack();
    if (!b) { px.style.display = "none"; return; }
    /* 蓋在返回鍵本身上面（四周多 12px）；寬螢幕（iPad、電腦）App 置中時也對得上 */
    var r = b.getBoundingClientRect();
    if (!r.width) { px.style.display = "none"; return; }
    px.style.left = Math.max(0, r.left - 12) + "px";
    px.style.width = (r.width + 24 + Math.min(0, r.left - 12)) + "px";
    px.style.height = (r.bottom + 12) + "px";
    px.style.display = "block";
  }
  function plan() { if (!raf) raf = requestAnimationFrame(sync); }
  function start() {
    var lay = document.getElementById("tk-layers");
    if (!lay) { setTimeout(start, 400); return; }
    px = document.createElement("div");
    px.id = "tk-back-px";
    px.setAttribute("aria-hidden", "true");
    px.style.cssText = "display:none;position:fixed;top:0;left:0;width:0;height:0;z-index:99996;background:transparent;-webkit-tap-highlight-color:transparent;touch-action:manipulation";
    document.body.appendChild(px);
    px.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      px.style.pointerEvents = "none";
      var el = document.elementFromPoint(e.clientX, e.clientY);
      px.style.pointerEvents = "";
      if (el && el !== px && typeof el.click === "function") el.click();
    });
    window.addEventListener("resize", plan);
    new MutationObserver(plan).observe(lay, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "disabled"] });
    plan();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
