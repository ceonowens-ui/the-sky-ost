/* live-v2.js — CHANCE App 直播（測試站用。正式站用的是 live.js，兩份不要搞混）
   CÉON 11/25：在 App 裡開直播，可以留言、看線上人數、按愛心；只給有 SIGNAL 私訊頻道的人看。
   - test-open.html（12/25 起）：LIVE 分頁＋「看示範直播」。LIVE_OFF＝不問後台、不送粉絲的登入資料、不開真的直播。
   - test-v2.html：真的連測試後台 /live/ws（WebSocket）。email＋兌換碼不放網址，連上後第一則訊息才送。
   - 送禮畫面、動畫、紀念卡是 Codex 12/15 原版（channel/ 資料夾，不改）。
   - 提示一律用 window.skyBanner（香檳白膠囊）。字都不小於 15px。 */
(function () {
  "use strict";
  var API = "https://the-sky-ost-api-test.anthonywen0693.workers.dev", ROOM = "main";
  /* 12/25：真的直播只在 test-v2.html 連測試後台；其他頁（test-open.html）只有示範，要開的時候改這一行 */
  var LIVE_OFF = !/test-v2/.test(location.pathname), TESTPG = /test-(v2|open)/.test(location.pathname);
  var WS_URL = API.replace(/^http/, "ws") + "/live/ws?room=" + ROOM;
  var NICK_KEY = "album-the-sky:nick";
  var EN = function () { return window.SKY_LANG === "en"; };
  var T = function (zh, en) { return EN() ? en : zh; };

  /* ---------- 樣式 ---------- */
  var css = [
    "#lv{position:fixed;inset:0;z-index:100001;background:#000;color:#fff;display:none;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:manipulation;font-family:-apple-system,BlinkMacSystemFont,'PingFang TC','Noto Sans TC',sans-serif}",
    "#lv.on{display:block}",
    "#lv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}",
    "#lv .lv-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.55) 0,rgba(0,0,0,0) 22%,rgba(0,0,0,0) 48%,rgba(0,0,0,.7) 100%)}",
    "#lv .lv-top{position:absolute;left:0;right:0;top:0;padding:calc(10px + env(safe-area-inset-top)) 12px 0 14px;display:flex;align-items:center;gap:8px}",
    /* V2-12（CÉON 11/25 選 B）：照 TikTok 直播的版面。左上「大頭貼＋名字＋幾人在看」膠囊、下面 LIVE；右上最近留言的人＋✕；
       留言一行一則「名字：內容」半透明底；商品卡在留言上方；底部購物袋、說點什麼、禮物、愛心。字一律 15 以上 */
    "#lv .lv-host{display:flex;align-items:center;gap:8px;min-width:0;background:rgba(0,0,0,.38);border-radius:26px;padding:4px 16px 4px 4px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}",
    "#lv .lv-ava{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none}",
    "#lv .lv-hn{display:flex;flex-direction:column;gap:1px;min-width:0}",
    "#lv .lv-name{font:700 16px/1.15 -apple-system,'PingFang TC',sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:38vw}",
    "#lv .lv-hs{font:500 15px/1.15 -apple-system,'PingFang TC',sans-serif;color:rgba(255,255,255,.85);white-space:nowrap;font-variant-numeric:tabular-nums}",
    "#lv .lv-badge{position:absolute;left:14px;top:calc(62px + env(safe-area-inset-top));display:inline-flex;align-items:center;height:26px;padding:0 9px;border-radius:6px;background:#FE2C55;font:800 15px/1 -apple-system,sans-serif;letter-spacing:.6px}",
    "#lv .lv-badge.off{background:rgba(255,255,255,.25)}",
    "@keyframes lvBlink{50%{opacity:.25}}",
    "#lv .lv-sp{flex:1}",
    "#lv .lv-vav{display:flex;align-items:center;margin-right:4px}",
    "#lv .lv-vav span{width:30px;height:30px;border-radius:50%;border:2px solid rgba(0,0,0,.6);margin-left:-9px;display:flex;align-items:center;justify-content:center;font:700 15px/1 -apple-system,'PingFang TC',sans-serif;color:#fff}",
    "#lv .lv-x{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#fff;display:flex;align-items:center;justify-content:center;padding:0;filter:drop-shadow(0 1px 3px rgba(0,0,0,.5))}",
    "#lv .lv-x svg{width:26px;height:26px}",
    "#lv .lv-title{display:none}",
    /* 下半部：商品卡＋留言，一起貼在底列上方 */
    "#lv .lv-low{position:absolute;left:12px;right:78px;bottom:calc(68px + env(safe-area-inset-bottom) + var(--lv-kb,0px));display:flex;flex-direction:column;align-items:flex-start;gap:10px;transition:bottom .2s;pointer-events:none}",
    "#lv .lv-pin{position:relative;width:min(290px,100%);display:none;align-items:center;gap:9px;padding:8px;border-radius:14px;background:rgba(255,255,255,.96);color:#111;box-shadow:0 6px 20px rgba(0,0,0,.3);font:600 16px/1.3 -apple-system,'PingFang TC',sans-serif;pointer-events:auto}",
    "#lv .lv-pin.on{display:flex;animation:lvPop .32s cubic-bezier(.2,1.3,.4,1)}",
    "@keyframes lvPop{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}",
    "#lv .lv-pin img{width:56px;height:56px;border-radius:9px;object-fit:cover;flex:none;background:#eee}",
    "#lv .lv-pt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}",
    "#lv .lv-pt b{font-size:16px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    "#lv .lv-pt .lv-pp{font:800 16px/1.25 -apple-system,sans-serif;color:#FE2C55}",
    "#lv .lv-pt .lv-pl{font-size:15px;color:#555}#lv .lv-pt .lv-pl.hot{color:#FE2C55}",
    "#lv .lv-pt .lv-pp s{display:block;font-weight:500;color:#888;font-size:15px}#lv .lv-pt .lv-lp{display:inline-block;margin-right:5px;padding:1px 5px;border-radius:4px;background:#FE2C55;color:#fff;font-size:15px}",
    "#lv .lv-buy{flex:none;min-width:52px;height:44px;padding:0 14px;border:0;border-radius:22px;background:#FE2C55;color:#fff;font:800 17px/1 -apple-system,'PingFang TC',sans-serif;white-space:nowrap}",
    "#lv .lv-buy[disabled]{background:#ccc;color:#666}",
    "#lv .lv-buy.got{background:#111;color:#F0DCA8}",
    "#lv .lv-state .lv-rs{display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.1);text-align:left;font:600 17px/1.4 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-state .lv-rs span{flex:1;min-width:0}#lv .lv-state .lv-rs button{flex:none;height:44px;padding:0 18px}",
    "#lv .lv-state button.ghost{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.5)}",
    "#screen-live .lt-res{margin:16px 14px 0;padding:16px;border-radius:18px;background:#1C1813;border:1px solid rgba(232,200,120,.5)}",
    "#screen-live .lt-res h4{margin:0 0 4px;font:700 18px/1.4 'Noto Sans TC',-apple-system,sans-serif;color:#E8C878}",
    "#screen-live .lt-res p{margin:0 0 12px;font:400 15px/1.6 'Noto Sans TC',-apple-system,sans-serif;color:#B9AD99}",
    "#screen-live .lt-res-r{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid rgba(255,255,255,.1)}",
    "#screen-live .lt-res-r div{flex:1;min-width:0;font:500 16px/1.45 'Noto Sans TC',-apple-system,sans-serif;color:#F6F1E7}#screen-live .lt-res-r div b{display:block;font-weight:700}",
    "#screen-live .lt-res-r .lt-btn{flex:none;height:46px;padding:0 20px}",
    "#lv .lv-px{position:absolute;right:-8px;top:-8px;width:30px;height:30px;border-radius:50%;border:0;background:#333;color:#fff;font:700 17px/1 sans-serif;padding:0}",
    "#lv .lv-chat{width:100%;max-height:34vh;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;gap:6px;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 22%);mask-image:linear-gradient(180deg,transparent 0,#000 22%)}",
    "#lv .lv-m{max-width:100%;padding:6px 12px;border-radius:16px;background:rgba(0,0,0,.38);font:500 15px/1.4 -apple-system,'PingFang TC',sans-serif;text-shadow:0 1px 2px rgba(0,0,0,.4);word-break:break-word;animation:lvIn .22s ease-out}",
    "#lv .lv-m b{font-weight:700}",
    "#lv .lv-m.sys{color:rgba(255,255,255,.82)}",
    "#lv .lv-m.artist{background:rgba(160,120,40,.55);border:1px solid #F0DCA8}#lv .lv-m.artist b{color:#F0DCA8}",
    "@keyframes lvIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
    /* 愛心飄 */
    "#lv .lv-hearts{position:absolute;right:4px;bottom:calc(64px + env(safe-area-inset-bottom) + var(--lv-kb,0px));width:76px;height:46vh;pointer-events:none;overflow:visible}",
    "#lv .lv-h{position:absolute;bottom:0;left:20px;font-size:30px;line-height:1;will-change:transform,opacity;animation:lvUp var(--d,2.4s) cubic-bezier(.25,.6,.4,1) forwards}",
    "@keyframes lvUp{0%{transform:translate(0,0) scale(.4);opacity:0}12%{transform:translate(calc(var(--x) * .2),-8%) scale(1.05);opacity:1}100%{transform:translate(var(--x),-100%) scale(.9);opacity:0}}",
    "#lv .lv-h.mine{font-size:34px}",
    /* 底部：購物袋、說點什麼、禮物、愛心 */
    "#lv .lv-bar{position:absolute;left:0;right:0;bottom:0;padding:8px 10px calc(10px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;transform:translateY(calc(var(--lv-kb,0px) * -1));transition:transform .2s}",
    "#lv .lv-in{flex:1;min-width:0;height:44px;border-radius:22px;border:0;background:rgba(0,0,0,.42);color:#fff;padding:0 16px;font:500 16px/1 -apple-system,'PingFang TC',sans-serif;outline:none;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);-webkit-user-select:text;user-select:text}",
    "#lv .lv-in::placeholder{color:rgba(255,255,255,.75)}",
    "#lv .lv-btn{position:relative;flex:none;width:44px;height:44px;border:0;border-radius:50%;background:rgba(0,0,0,.4);color:#fff;display:flex;align-items:center;justify-content:center;padding:0;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}",
    "#lv .lv-btn svg{width:25px;height:25px}",
    "#lv .lv-bag{color:#FFB648}#lv .lv-bag em{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;border-radius:10px;background:#FE2C55;color:#fff;font:700 15px/20px -apple-system,sans-serif;font-style:normal;text-align:center;padding:0 4px;display:none}#lv .lv-bag.has em{display:block}",
    "#lv .lv-send{display:none;width:auto;border-radius:22px;padding:0 16px;background:#FE2C55;font:700 16px/1 -apple-system,'PingFang TC',sans-serif;color:#fff}",
    "#lv.typing .lv-send{display:flex}#lv.typing .lv-heart,#lv.typing .lv-bag{display:none}",
    "#lv .lv-heart:active svg{transform:scale(.86)}#lv .lv-heart svg{transition:transform .12s}",
    "#lv .lv-btn[disabled]{opacity:.45}",
    /* V2-13（CÉON 11/25 選 A）：送 SIGNAL 給朋友。按「送朋友」→ 下面滑出填朋友 email 的小視窗 */
    "#lv .lv-gs{position:absolute;left:0;right:0;bottom:0;z-index:3;background:#fff;color:#111;border-radius:20px 20px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));transform:translateY(110%);transition:transform .28s cubic-bezier(.2,.9,.3,1);box-shadow:0 -10px 30px rgba(0,0,0,.3)}",
    "#lv .lv-gs.on{transform:translateY(calc(var(--lv-kb,0px) * -1))}",
    "#lv .lv-gs h3{margin:0 0 6px;font:800 19px/1.35 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-gs p{margin:0 0 14px;font:500 16px/1.55 -apple-system,'PingFang TC',sans-serif;color:#444}",
    "#lv .lv-gs input{width:100%;box-sizing:border-box;height:50px;border-radius:12px;border:1.5px solid #ccc;padding:0 14px;font:500 17px/1 -apple-system,sans-serif;color:#111;background:#fff;-webkit-user-select:text;user-select:text}",
    "#lv .lv-gs .lv-gb{display:flex;gap:10px;margin-top:14px}",
    "#lv .lv-gs button{flex:1;height:50px;border-radius:25px;border:0;font:800 17px/1 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-gs .go{background:#FE2C55;color:#fff}#lv .lv-gs .no{background:#eee;color:#333;flex:0 0 34%}",
    "#lv .lv-gs button[disabled]{opacity:.5}",
    /* 中間狀態：連線中、還沒開播、已結束、只給會員 */
    "#lv .lv-state{position:absolute;left:24px;right:24px;top:50%;transform:translateY(-50%);text-align:center;display:none}",
    "#lv .lv-state.on{display:block}",
    /* 12/25：紀念卡的標題是整條寬，會蓋住 ✕（看得到、按不到）→ 下播時上排放在紀念卡上面。放大看卡是另外一層，不受影響 */
    "#lv.ended .lv-top{z-index:2}",
    "#lv .lv-state h3{margin:0 0 10px;font:800 22px/1.35 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-state p{margin:0 0 18px;font:500 17px/1.6 -apple-system,'PingFang TC',sans-serif;color:rgba(255,255,255,.8)}",
    "#lv .lv-state button{height:48px;padding:0 26px;border-radius:24px;border:0;background:#D6B66F;color:#111;font:700 17px/1 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-spin{width:34px;height:34px;margin:0 auto 14px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:#fff;animation:lvSpin .9s linear infinite}",
    "@keyframes lvSpin{to{transform:rotate(360deg)}}",
    "#lv .lv-sound{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:none;height:48px;padding:0 20px;border-radius:24px;border:0;background:rgba(0,0,0,.6);color:#fff;font:700 17px/1 -apple-system,'PingFang TC',sans-serif;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}",
    "#lv .lv-sound.on{display:block}",
    /* 等畫面（12/25）：第一個畫面出來之前是黑的 → 字放正中間；播到一半斷線，臉還停在畫面上 → 縮成左上角一小條（Codex 原版的位置） */
    "#lv .lv-state.w{top:46%}#lv .lv-state.w p{margin:0}",
    "#lv .lv-offair{position:absolute;left:24px;right:24px;top:46%;transform:translateY(-50%);text-align:center;display:none;pointer-events:none}",
    "#lv.ready .lv-offair.on{display:block}",
    "#lv .lv-offair p{margin:0;white-space:pre-line;text-wrap:balance;font:500 17px/1.6 -apple-system,'PingFang TC',sans-serif;color:rgba(255,255,255,.88);text-shadow:0 1px 4px rgba(0,0,0,.6)}",
    "#lv.ready.vcut .lv-offair.on{left:14px;right:auto;top:calc(62px + env(safe-area-inset-top));transform:none;z-index:3;display:flex;align-items:center;gap:10px;box-sizing:border-box;min-height:44px;max-width:calc(100% - 28px);padding:0 18px 0 14px;border-radius:24px;border:1px solid #ffffff42;background:#271525e6}",
    "#lv.vcut .lv-offair .lv-spin{flex:none;width:18px;height:18px;margin:0;border-width:2.5px}#lv.vcut .lv-offair p{font:600 16px/1.3 -apple-system,'PingFang TC',sans-serif;color:#fff;text-shadow:none}",
    "#lv.vcut .lv-badge,#lv.vcut .lv-board{display:none}#lv.vcut .lv-sh{top:calc(116px + env(safe-area-inset-top))}",
    "#lv:not(.ready) .lv-bar,#lv:not(.ready) .lv-low,#lv:not(.ready) .lv-hearts,#lv:not(.ready) .lv-board,#lv:not(.ready) .lv-bl,#lv:not(.ready) .lv-sh,#lv:not(.ready) .lv-nn,#lv:not(.ready) .lv-dend,#lv:not(.ready) .lv-sound,#lv:not(.ready) .lv-hs,#lv:not(.ready) .lv-vav{display:none}",
    "#lv .lv-why{margin-top:-6px;font-size:15px;color:rgba(255,255,255,.6)}",
    /* SIGNAL 頁的入口 */
    "#lv-entry{position:fixed;right:14px;top:calc(12px + env(safe-area-inset-top));z-index:9000;display:none;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:18px;border:0;background:#E5322D;color:#fff;font:800 16px/1 -apple-system,'PingFang TC',sans-serif;letter-spacing:.5px;pointer-events:auto;box-shadow:0 4px 14px rgba(229,50,45,.35)}",
    "#lv-entry.on{display:inline-flex}#lv-entry i{width:8px;height:8px;border-radius:50%;background:#fff;animation:lvBlink 1.4s infinite}",
    /* V2-14（CÉON 11/25，照 Figma「CHANCE App · LIVE 分頁」）：LIVE 分頁 */
    "#screen-live{padding:calc(14px + env(safe-area-inset-top)) 0 calc(130px + env(safe-area-inset-bottom));color:#F3EADB}",
    "#screen-live .lt-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 16px}",
    "#screen-live .lt-ttl{font-family:var(--font-label,'Bodoni Moda',serif);font-weight:600;font-size:32px;letter-spacing:.14em;color:#F3EADB}",
    "#screen-live .lt-chip{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px 0 12px;border-radius:20px;border:1px solid #3A3128;background:transparent;color:#F3EADB;font:500 15px/1 'Noto Sans TC',-apple-system,sans-serif}",
    "#screen-live .lt-chip svg{width:18px;height:18px;color:#E8C878}",
    "#screen-live .lt-hero{position:relative;margin:0 14px;min-height:418px;border-radius:22px;overflow:hidden;background:#1C1813 url(assets/images/artist-background.jpg) center 28%/cover no-repeat;display:flex;flex-direction:column;justify-content:flex-end;padding:16px 18px 18px;box-sizing:border-box}",
    "#screen-live .lt-hero::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0,rgba(0,0,0,.05) 40%,rgba(8,8,9,.92) 100%)}",
    "#screen-live .lt-hero>*{position:relative}",
    "#screen-live .lt-tags{position:absolute;left:16px;top:16px;display:flex;gap:8px}",
    "#screen-live .lt-pill{display:inline-flex;align-items:center;height:30px;padding:0 10px;border-radius:8px;background:rgba(8,8,9,.6);font:500 15px/1 'Noto Sans TC',-apple-system,sans-serif;color:#F3EADB}",
    "#screen-live .lt-pill.red{background:#FE2C55;color:#fff;font-weight:700;letter-spacing:.04em}",
    "#screen-live .lt-host{display:flex;align-items:center;gap:8px;margin-bottom:6px;font:500 16px/1.2 'Noto Sans TC',sans-serif}",
    "#screen-live .lt-host img{width:32px;height:32px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px #FE2C55}",
    "#screen-live .lt-date{font-family:var(--font-serif-tc,'Noto Serif TC',serif);font-weight:600;font-size:26px;line-height:1.3}",
    "#screen-live .lt-big{font-family:var(--font-serif-tc,'Noto Serif TC',serif);font-weight:600;font-size:23px;line-height:1.35}",
    "#screen-live .lt-sub{margin-top:4px;font:400 16px/1.45 'Noto Sans TC',sans-serif;color:#B9AD99}",
    "#screen-live .lt-cd{display:flex;justify-content:center;gap:10px;margin:14px 0 12px}",
    "#screen-live .lt-u{min-width:66px;padding:6px 10px 8px;border-radius:12px;background:rgba(8,8,9,.62);border:1px solid rgba(255,255,255,.1);text-align:center;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}",
    "#screen-live .lt-u b{display:block;font-family:var(--font-label,'Bodoni Moda',serif);font-weight:500;font-size:40px;line-height:1.1;font-variant-numeric:tabular-nums}",
    "#screen-live .lt-u span{font:500 15px/1.2 'Noto Sans TC',sans-serif;color:#E8C878}",
    "#screen-live .lt-btns{display:flex;gap:10px;margin-top:14px}",
    "#screen-live .lt-btn{flex:1;height:50px;border-radius:25px;border:0;display:inline-flex;align-items:center;justify-content:center;gap:8px;font:700 17px/1 'Noto Sans TC',-apple-system,sans-serif}",
    "#screen-live .lt-btn svg{width:20px;height:20px}",
    "#screen-live .lt-btn.w{background:#fff;color:#111}#screen-live .lt-btn.r{background:#FE2C55;color:#fff}#screen-live .lt-btn.o{flex:0 0 auto;padding:0 18px;background:transparent;border:1.5px solid #E8C878;color:#E8C878}",
    "#screen-live .lt-btn.on{background:rgba(255,255,255,.16);color:#fff}",
    "#screen-live .lt-note{display:flex;align-items:center;gap:8px;margin:16px 18px 0;font:400 15px/1.5 'Noto Sans TC',sans-serif;color:#B9AD99}",
    "#screen-live .lt-note svg{width:18px;height:18px;flex:none;color:#D6B66F}",
    ".navbtn[data-screen=live] .navico{position:relative}.nav-live-dot{position:absolute;top:-3px;right:-6px;width:9px;height:9px;border-radius:50%;background:#FE2C55;box-shadow:0 0 0 2px rgba(20,16,12,.9);display:none}body.sky-live-on .nav-live-dot{display:block}",
    "/* L26（CÉON 12/01，照 Figma「四個分頁（液態玻璃）」的 LIVE）：模糊照片背景＋玻璃直播卡＋「直播裡可以做什麼」清單；功能不變 */",
    "#screen-live.screen-sub{background:#060504!important;overflow-x:hidden}",
    "#screen-live::before{content:'';position:absolute;left:-8%;right:-8%;top:0;height:900px;background:radial-gradient(300px 300px at 10% 40%,rgba(214,182,111,.40),transparent 70%),radial-gradient(280px 280px at 92% 80%,rgba(214,182,111,.30),transparent 70%),url(assets/images/artist-background.jpg) center 20%/cover no-repeat;filter:blur(22px) brightness(.55);opacity:.9;-webkit-mask-image:linear-gradient(#000 55%,transparent);mask-image:linear-gradient(#000 55%,transparent);pointer-events:none;z-index:0}",
    "#screen-live>*{position:relative;z-index:1}",
    "#screen-live .lt-chip{border-color:rgba(230,203,149,.45);background:rgba(255,255,255,.06);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}",
    "#screen-live .lt-hero{min-height:0;display:block;padding:16px 18px 20px;background:linear-gradient(160deg,rgba(255,255,255,.13),rgba(255,255,255,.03) 42%,rgba(20,16,11,.32));-webkit-backdrop-filter:blur(16px) saturate(1.8);backdrop-filter:blur(16px) saturate(1.8);border-radius:28px;box-shadow:0 22px 56px rgba(0,0,0,.5);overflow:hidden}",
    "#screen-live .lt-hero::before{background:linear-gradient(135deg,rgba(255,255,255,.75),rgba(255,255,255,.12) 42%,rgba(230,203,149,.55));border-radius:inherit;padding:1.2px;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}",
    "#screen-live .lt-pv{height:150px;margin:0 0 16px;border-radius:20px;background:#1C1813 url(assets/images/artist-background.jpg) center 28%/cover no-repeat;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}",
    "#screen-live .lt-tags{left:28px;top:28px}",
    "#screen-live .lt-big{font-size:24px}#screen-live .lt-sub{color:#D9D0C2}",
    "#screen-live .lt-btn{height:54px;border-radius:27px}",
    "#screen-live .lt-btn.w{background:linear-gradient(90deg,#B8964F,#D6B66F 52%,#F0DCA8);color:#17130B}",
    "#screen-live .lt-res{background:linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,.03) 42%,rgba(20,16,11,.32));-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(230,203,149,.45);border-radius:24px}",
    "#screen-live .lt-sec{margin:22px 22px 8px;font:500 15px/1.4 'Noto Sans TC',-apple-system,sans-serif;letter-spacing:.06em;color:#E6CB95}",
    "#screen-live .lt-list{position:relative;margin:0 14px;border-radius:24px;background:linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,.03) 42%,rgba(20,16,11,.30));-webkit-backdrop-filter:blur(16px) saturate(1.8);backdrop-filter:blur(16px) saturate(1.8);box-shadow:0 18px 44px rgba(0,0,0,.45);overflow:hidden}",
    "#screen-live .lt-list::before{content:'';position:absolute;inset:0;border-radius:inherit;padding:1.2px;background:linear-gradient(135deg,rgba(255,255,255,.75),rgba(255,255,255,.12) 42%,rgba(230,203,149,.55));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}",
    "#screen-live .lt-row{display:flex;align-items:center;gap:14px;height:56px;padding:0 18px;font:500 17px/1.3 'Noto Sans TC',-apple-system,sans-serif;color:#F4EDE0;border-top:1px solid rgba(255,255,255,.1)}#screen-live .lt-row:first-child{border-top:0}",
    "#screen-live .lt-row svg{flex:none;width:24px;height:24px;color:#E6CB95}",
    /* L27（CÉON 12/09「直播改 BL 粉絲版」，規格 直播-BL點數-20261209 第 4 節）：發光留言、守護榜、徽章、特效。字一律 15 以上 */
    /* 12/25（CÉON「一次修好」）：禮物只留一顆鈕、一張面板。面板是 Codex 那一張（channel/live-gifts.css），「被看見的留言」是同一張的第二頁 */
    "#lv .lv-btn[hidden],#lv .lv-nn[hidden],#lv .lv-gt[hidden],#lv .lv-say[hidden]{display:none}#lv .gift-choices[hidden]{display:none!important}",
    "#lv .lv-stk img{width:34px;height:34px;object-fit:contain;pointer-events:none}",
    "#lv.typing .lv-stk,#lv.naming .lv-stk,#lv.naming .lv-heart,#lv.naming .lv-bag{display:none}#lv.naming .lv-send{display:flex}",
    "#lv .lv-bar{z-index:2}",
    "#lv .gift-sheet{box-sizing:border-box;padding-bottom:var(--lv-kb,0px)}#lv.keyboard .gift-sheet section{max-height:calc(var(--lv-vh,100vh) - 8px);padding-bottom:14px}",
    "#lv .lv-gt{display:flex;gap:4px;margin:2px 0 12px;padding:4px;border-radius:26px;background:#ffffff12;box-shadow:inset 0 0 0 1px #ffffff26}",
    "#lv .lv-gt button{flex:1;min-width:0;height:44px;padding:0 6px;border:0;border-radius:22px;background:transparent;color:#efd5c0;font:600 16px/1 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-gt button.on{background:#ffe5cd;color:#28182a}",
    "#lv .lv-say textarea{display:block;width:100%;box-sizing:border-box;height:78px;resize:none;border-radius:18px;border:1px solid #ffffff4d;background:#0d071273;color:#fff;padding:12px 14px;font:500 17px/1.45 -apple-system,'PingFang TC',sans-serif;outline:none;-webkit-user-select:text;user-select:text}",
    "#lv .lv-say textarea:focus{border-color:#ffe5cd}#lv .lv-say textarea::placeholder{color:#ffffffa6}",
    "#lv .lv-sh-cnt{margin:7px 4px 10px;text-align:right;font:500 15px/1 -apple-system,sans-serif;color:#efd5c0;font-variant-numeric:tabular-nums}",
    "#lv .lv-tiers{display:flex;gap:7px}",
    "#lv .lv-tier{flex:1;min-width:0;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:8px 4px;border-radius:18px;border:1px solid #ffffff2b;background:#ffffff0d;color:#fff}",
    "#lv .lv-tier b{font:650 18px/1.1 -apple-system,'PingFang TC',sans-serif;color:#ffe5cd;font-variant-numeric:tabular-nums}#lv .lv-tier span{font:500 15px/1.2 -apple-system,'PingFang TC',sans-serif;color:#efd5c0}",
    "@media(max-width:350px){#lv .gift-sheet header>:first-child{white-space:nowrap;flex:none}#lv .lv-tier b{font-size:16px;letter-spacing:-.3px;white-space:nowrap}#lv.demo .lv-ava{display:none}#lv.demo .lv-host{padding-left:14px}}",
    "#lv .lv-tier.on{border-color:#ffe5cd;background:#ffe5cd29}#lv .lv-tier.poor b{color:#a8979c}",
    "#lv .lv-sh-ex{margin:12px 4px 0;font:500 15px/1.5 -apple-system,'PingFang TC',sans-serif;color:#efd5c0}",
    "#lv .lv-say-go{width:100%;margin-top:14px;min-height:52px;border:1px solid #fff;border-radius:28px;background:linear-gradient(125deg,#fff8f4,#f1d7bc);color:#27181f;font:650 17px/1 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-say-go.poor{border-color:#fff3;background:#4a3c48;color:#cbbcc4}",
    /* 第一次留言先取名字（12/25）：打好的那句一直看得到，貼在打字框上面，鍵盤蓋不到（Codex 原版的做法） */
    "#lv .lv-nn{position:absolute;left:10px;right:10px;bottom:calc(66px + env(safe-area-inset-bottom) + var(--lv-kb,0px));z-index:3;display:flex;align-items:center;gap:4px;box-sizing:border-box;padding:9px 4px 10px 16px;border-radius:22px;border:1px solid #ffcf9d6b;background:#2b1a29f5;color:#fff0df;transition:bottom .2s}",
    "#lv .lv-nn div{flex:1;min-width:0}#lv .lv-nn b{display:block;font:650 16px/1.35 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-nn span{display:block;margin-top:5px;padding-left:9px;border-left:3px solid #ffdfac;font:500 16px/1.35 -apple-system,'PingFang TC',sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#lv .lv-nn button{flex:none;width:44px;height:44px;padding:0;border:0;background:transparent;color:inherit;font:300 28px/1 -apple-system,sans-serif}",
    "#lv .lv-nn.no{animation:lvNudge .34s}@keyframes lvNudge{20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}",
    "#lv.naming .lv-low{bottom:calc(150px + env(safe-area-inset-bottom) + var(--lv-kb,0px))}#lv.naming .lv-pin{display:none}",
    /* 鍵盤打開時 iPhone 會把整頁往上推，通知跟著跑出畫面 → 貼回看得到的最上面 */
    "body.lv-kb .skyA.skyU{top:calc(var(--lv-vt,0px) + env(safe-area-inset-top) + 12px)}",
    /* 示範直播（只有測試頁）：右上多一顆「結束示範」，按了看下播畫面和紀念卡 */
    "#lv .lv-dend{display:none;flex:none;align-items:center;height:44px;padding:0 14px;border:1px solid #ffffff59;border-radius:22px;background:rgba(0,0,0,.45);color:#fff;font:600 16px/1 -apple-system,'PingFang TC',sans-serif;white-space:nowrap}#lv.demo.ready .lv-dend{display:inline-flex}#lv.demo .lv-vav{display:none}",
    /* 守護榜（上方一排前 3 名，點了展開） */
    "#lv .lv-board{position:absolute;left:78px;right:12px;top:calc(62px + env(safe-area-inset-top));height:28px;display:none;align-items:center;gap:6px;overflow:hidden;padding:0;border:0;background:transparent;color:#fff;text-align:left}",
    "#lv.ready:not(.vcut) .lv-board.on{display:flex}",   /* 12/25：下播畫面、畫面中斷時不出現（以前會壓到字） */
    "#lv .lv-bc{display:inline-flex;align-items:center;gap:5px;min-width:0;height:28px;padding:0 9px 0 3px;border-radius:14px;background:rgba(0,0,0,.45);font:600 15px/1 -apple-system,'PingFang TC',sans-serif;white-space:nowrap;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}",
    "#lv .lv-bc i{flex:none;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 15px/1 -apple-system,sans-serif;font-style:normal;color:#1A140C}",
    "#lv .lv-bc .r1,#lv .lv-bl .r1{background:linear-gradient(180deg,#FFE7A3,#D6A846)}#lv .lv-bc .r2,#lv .lv-bl .r2{background:linear-gradient(180deg,#F2F2F2,#A9AFB8)}#lv .lv-bc .r3,#lv .lv-bl .r3{background:linear-gradient(180deg,#F3C9A0,#B3794A)}",
    "#lv .lv-bc em{font-style:normal;max-width:4.2em;overflow:hidden;text-overflow:ellipsis}",
    "#lv .lv-bc span{color:#F0DCA8;font-variant-numeric:tabular-nums}",
    "#lv .lv-bl{position:absolute;left:12px;right:12px;top:calc(96px + env(safe-area-inset-top));z-index:2;display:none;padding:14px 16px 10px;border-radius:18px;background:rgba(20,16,12,.92);border:1px solid rgba(240,220,168,.45);box-shadow:0 10px 30px rgba(0,0,0,.45);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}",
    "#lv .lv-bl.on{display:block;animation:lvPop .25s ease-out}",
    "#lv .lv-bl h4{margin:0 0 6px;font:800 17px/1.3 -apple-system,'PingFang TC',sans-serif;color:#F0DCA8}",
    "#lv .lv-bl p{margin:0 0 6px;font:500 15px/1.45 -apple-system,'PingFang TC',sans-serif;color:#B9AD99}",
    "#lv .lv-bl-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid rgba(255,255,255,.1);font:600 17px/1.3 -apple-system,'PingFang TC',sans-serif}",
    "#lv .lv-bl-r i{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 16px/1 -apple-system,sans-serif;font-style:normal;color:#1A140C}",
    "#lv .lv-bl-r em{flex:1;min-width:0;font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#lv .lv-bl-r span{color:#F0DCA8;font-variant-numeric:tabular-nums}",
    /* 徽章（名字旁邊的寶石，三級：銅、銀、金） */
    "#lv .lv-bd{display:inline-flex;vertical-align:-4px;width:20px;height:20px;margin-right:4px;border-radius:50%;align-items:center;justify-content:center;box-shadow:0 0 0 1.5px rgba(0,0,0,.35)}",
    "#lv .lv-bd svg{width:13px;height:13px}",
    "#lv .lv-bd.b1{background:linear-gradient(180deg,#F3C9A0,#B3794A)}#lv .lv-bd.b2{background:linear-gradient(180deg,#FFFFFF,#9AA3AE)}#lv .lv-bd.b3{background:linear-gradient(180deg,#FFE7A3,#D6A846);box-shadow:0 0 0 1.5px rgba(0,0,0,.35),0 0 8px rgba(255,214,120,.8)}",
    /* 留言區：送禮那一行、發光留言那一行 */
    "#lv .lv-m.gv{background:rgba(120,88,30,.55);color:#FFE9B8}#lv .lv-m.gv img{width:24px;height:20px;object-fit:contain;vertical-align:-4px;margin-left:4px}",
    "#lv .lv-m.shm{background:rgba(40,30,10,.6);border:1.5px solid #E8C878}",
    "#lv .lv-seen{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:9px;background:#E8C878;color:#1A140C;font:700 15px/1.35 -apple-system,'PingFang TC',sans-serif}",
    /* 發光留言（最上面一條金框，停 sec 秒，排隊） */
    "#lv .lv-sh{position:absolute;left:12px;right:12px;top:calc(98px + env(safe-area-inset-top));z-index:1;pointer-events:none}",
    "#lv .lv-shc{position:relative;padding:11px 14px 13px;border-radius:16px;background:linear-gradient(160deg,rgba(60,44,14,.88),rgba(24,18,8,.86));border:2px solid #E8C878;box-shadow:0 0 18px rgba(232,200,120,.45);overflow:hidden;animation:lvShIn .4s cubic-bezier(.2,1.2,.4,1)}",
    "#lv .lv-shc.t2{box-shadow:0 0 26px rgba(255,210,110,.7)}#lv .lv-shc.t3{border-width:2.5px;animation:lvShIn .4s cubic-bezier(.2,1.2,.4,1),lvGlow 1.6s ease-in-out .4s infinite}",
    "#lv .lv-shc.out{animation:lvShOut .35s ease-in forwards}",
    "@keyframes lvShIn{from{opacity:0;transform:translateY(-14px) scale(.96)}to{opacity:1;transform:none}}",
    "@keyframes lvShOut{to{opacity:0;transform:translateY(-10px)}}",
    "@keyframes lvGlow{50%{box-shadow:0 0 34px rgba(255,214,120,.95)}}",
    "#lv .lv-shn{display:flex;align-items:center;gap:6px;font:800 16px/1.3 -apple-system,'PingFang TC',sans-serif;color:#F0DCA8}",
    "#lv .lv-shn .lv-shp{margin-left:auto;font:700 15px/1 -apple-system,sans-serif;color:#E8C878;font-variant-numeric:tabular-nums}",
    "#lv .lv-shx{margin-top:5px;font:600 18px/1.45 -apple-system,'PingFang TC',sans-serif;color:#fff;word-break:break-word}",
    "#lv .lv-shc .lv-seen{margin:8px 0 0}",
    "#lv .lv-shbar{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#E8C878;transform-origin:left;animation:lvBar linear forwards}",
    "@keyframes lvBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}",
    /* 特效：臉部畫布＋飛過畫面 */
    "#lv .lv-fxc{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}",
    "#lv .lv-fly{position:absolute;inset:0;pointer-events:none;overflow:hidden}",
    "#lv .lv-fg{position:absolute;left:0;top:0;width:150px;will-change:transform,opacity;animation:lvFly 3.6s cubic-bezier(.3,.6,.4,1) forwards;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45))}",
    "@keyframes lvFly{0%{transform:translate(-40vw,62vh) scale(.5) rotate(-12deg);opacity:0}15%{opacity:1}50%{transform:translate(calc(50vw - 75px),34vh) scale(1.15) rotate(0)}85%{opacity:1}100%{transform:translate(105vw,8vh) scale(.8) rotate(10deg);opacity:0}}",
    "#lv .lv-rain{position:absolute;top:0;font-size:34px;line-height:1;will-change:transform,opacity;animation:lvRain var(--d,2.8s) linear forwards}",
    "@keyframes lvRain{0%{transform:translateY(-12vh) rotate(0);opacity:0}10%{opacity:1}100%{transform:translateY(105vh) rotate(var(--r,20deg));opacity:.85}}",
    /* LIVE 分頁：我的點數 */
    "#screen-live .lt-pts{display:flex;align-items:center;gap:12px;margin:16px 14px 0;padding:14px 18px;border-radius:22px;background:linear-gradient(160deg,rgba(255,255,255,.12),rgba(255,255,255,.03) 42%,rgba(20,16,11,.32));border:1px solid rgba(230,203,149,.45);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}",
    "#screen-live .lt-pts svg{flex:none;width:30px;height:30px;color:#E6CB95}",
    "#screen-live .lt-pts div{flex:1;min-width:0;font:500 15px/1.45 'Noto Sans TC',-apple-system,sans-serif;color:#B9AD99}#screen-live .lt-pts div b{display:block;font:600 17px/1.4 'Noto Sans TC',-apple-system,sans-serif;color:#F4EDE0}",
    "#screen-live .lt-pts strong{font:700 28px/1 -apple-system,sans-serif;color:#F0DCA8;font-variant-numeric:tabular-nums}",
    "@media (prefers-reduced-motion:reduce){#lv .lv-h{animation-duration:1.2s}#lv .lv-badge i,#lv-entry i{animation:none}#lv .lv-shc.t3{animation:none}}"
  ].join("\n");
  var st = document.createElement("style"); st.id = "lv-css"; st.textContent = css; document.head.appendChild(st);

  /* ---------- 畫面 ---------- */
  var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var root = document.createElement("div"); root.id = "lv"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("data-no-translate", "");
  root.innerHTML =
    '<video playsinline webkit-playsinline preload="none" crossorigin="anonymous"></video><canvas class="lv-fxc" aria-hidden="true"></canvas><div class="lv-shade"></div>' +
    '<div class="lv-top"><span class="lv-host"><img class="lv-ava" src="assets/images/avatar.jpg" alt=""><span class="lv-hn"><span class="lv-name">成晞 Chance</span><span class="lv-hs"><span class="lv-v">0</span><span class="lv-vt"> 人在看</span></span></span></span>' +
    '<span class="lv-sp"></span><span class="lv-vav" aria-hidden="true"></span><span class="lv-ht" hidden>0</span><button type="button" class="lv-dend"></button>' +
    '<button type="button" class="lv-x" aria-label="關閉"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    '<span class="lv-badge">LIVE</span><div class="lv-title"></div>' +
    '<button type="button" class="lv-board" aria-label="守護榜"></button><div class="lv-bl" aria-live="polite"></div><div class="lv-sh" aria-live="polite"></div>' +
    '<div class="lv-stars" aria-hidden="true"></div><div class="lv-focus" hidden></div>' +   /* 12/20 GPT 送禮版：別人送禮的小卡放在 lv-stars 這一條 */
    '<div class="lv-low"><div class="lv-pin" aria-live="polite"></div><div class="lv-chat" aria-live="polite"></div></div><div class="lv-hearts" aria-hidden="true"></div><div class="lv-fly" aria-hidden="true"></div>' +
    '<button type="button" class="lv-sound"></button><div class="lv-offair"><div class="lv-spin"></div><p></p></div>' +
    '<div class="lv-state"></div>' +
    '<div class="lv-nn" hidden><div role="status"><b></b><span></span></div><button type="button">×</button></div>' +
    '<form class="lv-gs" autocomplete="off" novalidate><h3></h3><p></p><input type="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="120"><div class="lv-gb"><button type="button" class="no"></button><button type="submit" class="go"></button></div></form>' +
    '<form class="lv-bar" autocomplete="off"><button type="button" class="lv-btn lv-bag" aria-label="商品"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><em>1</em></button><input class="lv-in" type="text" enterkeyhint="send" maxlength="80">' +
    '<button type="submit" class="lv-btn lv-send">送出</button>' +
    '<button type="button" class="lv-btn lv-stk" hidden aria-label="直播禮物"><img alt="" src="channel/jewels/kiss.webp"></button>' +
    '<button type="button" class="lv-btn lv-heart" aria-label="愛心"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg></button></form>';
  var $ = function (s) { return root.querySelector(s); };
  var video = $("video"), chat = $(".lv-chat"), hearts = $(".lv-hearts"), input = $(".lv-in"), stateBox = $(".lv-state"), soundBtn = $(".lv-sound");

  /* 12/05（跟正式站 live.js 一樣）：直播和歌不同時出聲——直播一出聲就停歌；歌開始播就停直播畫面 */
  function lvAudible() { if (!video.paused && !video.muted) { try { if (window.skyLivePauseMusic) window.skyLivePauseMusic(); } catch (e) {} } }
  video.addEventListener("play", lvAudible); video.addEventListener("volumechange", lvAudible);
  window.skyLiveStopForMusic = function () { if (!video.paused) { try { video.pause(); } catch (e) {} } };

  /* ---------- 狀態 ---------- */
  var ws = null, opened = false, wantOpen = false, tries = 0, retryT = null, pingT = null, lastRx = 0, netBanner = null;
  var room = null, me = null, denied = false, hls = null, hlsUrl = "", seen = {}, myHearts = 0, heartBuf = 0, heartT = null, sending = null, kb = 0;

  function fmt(n) { n = Number(n) || 0; if (n >= 1e4) return (EN() ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + "K" : (n / 1e4).toFixed(n >= 1e5 ? 0 : 1) + "萬"); return String(n); }
  function who() { try { return window.skyLiveWho ? window.skyLiveWho() : null; } catch (e) { return null; } }
  function nick() { if (pv) return pvNick; try { return (localStorage.getItem(NICK_KEY) || "").trim(); } catch (e) { return ""; } }
  function banner(id, title, body, ms, busy, icon) {   /* icon：ok 成功、info 提醒（沒寫就是這個）、bell 開播開賣 */
    if (!window.skyBanner) return null;
    var old = document.getElementById(id); if (old && old.__api) { old.id = ""; old.__api.hide(); }
    var b = window.skyBanner({ id: id, title: title, body: body, ms: ms || 0, icon: icon || (id === "lv-offer" || id === "lv-remind" ? "bell" : "info") }); if (b && busy) b.set(title, body, true); return b;
  }

  function lastWho() {   /* 只給測試站：被擋時用的是哪個測試帳號（真實帳號不顯示 email） */
    var w = who(); if (!w) return "；沒有登入資料";
    return "；" + (/@load\.test$/.test(w.email) ? w.email : (w.email ? "真實帳號" : "沒有 email")) + "，碼 " + String(w.code || "").length + " 字" + (w.card ? "，錢包卡" : "");
  }
  function showState(kind, why) {
    if (cardView) cardView.close(true, false);
    var version = ++stateVersion;
    root.classList.toggle("ended", kind === "ended"); stateBox.classList.remove("has-card"); stateBox.classList.toggle("w", kind === "wait");
    root.classList.toggle("ready", kind === "ready");
    if (kind === "ready") { stateBox.classList.remove("on"); stateBox.innerHTML = ""; return; }
    var h = "";
    if (kind === "wait") h = '<div class="lv-spin"></div><p>' + T("載入畫面中…", "Loading video…") + "</p>";
    else if (kind === "signal") h = "<h3>" + T("直播是給 SIGNAL 會員看的", "This live is for SIGNAL members") + "</h3><p>" + T("有 SIGNAL 私訊頻道（或全解鎖方案）就能看直播、留言、按愛心。", "Members of the SIGNAL channel (or the full unlock plan) can watch, chat and send hearts.") + "</p>" + (why && /test-v2/.test(location.pathname) ? '<p class="lv-why">（測試資訊：' + ({ nocred: "這支手機沒有讀到 SIGNAL 登入", server: "後台說不是會員", timeout: "連線太久沒回應" }[why] || why) + lastWho() + "）</p>" : "") + '<button type="button" data-lv="close">' + T("知道了", "OK") + "</button>";
    else if (kind === "idle") h = "<h3>" + T("還沒開播", "Not live yet") + "</h3><p>" + T("Chance 一開播，這裡就會自動開始，不用重新整理。", "It starts here by itself as soon as Chance goes live.") + '</p><button type="button" data-lv="close">' + T("知道了", "OK") + "</button>";
    else if (kind === "ended") {
      var rs = resAll(), pb = room && room.payBy;
      h = "<h3>" + T("直播已結束", "The live has ended") + "</h3>";
      if (rs.length) {
        endSeen = true;   /* 已經在結束畫面看過付款提醒，回到 App 不再跳一次通知 */
        h += "<p>" + (pb ? T("你搶到的還沒付款。請在 " + hhmm(pb) + " 前付款，時間到沒付會自動釋出。", "You haven't paid yet. Please pay before " + hhmm(pb) + " or it will be released.") : T("你搶到的還沒付款。請在 30 分鐘內付款，時間到沒付會自動釋出。", "You haven't paid yet. Please pay within 30 minutes or it will be released.")) + "</p>";
        rs.forEach(function (r) { h += '<div class="lv-rs"><span>' + esc(r.title) + "　NT$" + resPrice(r) + '</span><button type="button" data-lv="payres" data-rid="' + esc(r.rid) + '">' + T("去付款", "Pay") + "</button></div>"; });
        h += '<button type="button" class="ghost" data-lv="close">' + T("稍後再付", "Pay later") + "</button>";
        resSync(function (ch) { if (ch && room && room.status === "ended" && opened) showState("ended"); });
      } else if (gptWatched && gptAt && window.ChanceMemento) { h += '<div class="lv-keepsake" aria-live="polite"></div>'; stateBox.classList.add("has-card"); }
      else h += "<p>" + T("謝謝你來。", "Thanks for being here.") + '</p><button type="button" data-lv="close">' + T("關閉", "Close") + "</button>";
    }
    stateBox.innerHTML = h; stateBox.classList.add("on");
    if (stateBox.classList.contains("has-card")) makeCard(version);
  }
  function paintRoom() {
    if (!room) return;
    var live = room.status === "live";
    $(".lv-badge").classList.toggle("off", !live);
    $(".lv-title").textContent = room.title || "";
    $(".lv-ht").textContent = fmt(room.hearts);
    paintOffer();
    input.disabled = !live;
    if (!naming) input.placeholder = me && me.banned ? T("你目前不能留言", "You can't chat right now") : T("說點什麼…", "Say something…");
    if (me && me.banned) input.disabled = true;
    $(".lv-heart").disabled = !live; if (!live) closeSheet(); paintStk();
    if (live) showState("ready"); else showState(room.status === "ended" ? "ended" : "idle");
    if (live && room.hls) playHls(room.hls); else { stopVideo(); if (live) vState("soon"); }
  }

  /* ---------- 影像（iPhone 用內建 HLS；電腦瀏覽器才載入 hls.js） ---------- */
  /* ---------- 直播中開賣（置頂商品卡） ----------
     庫存讀公開的資料（跟 SHOP 頁同一份）：門票 /ticket/events、生日周邊 /ticket/merch、官方卡包 the-sky-shop /shop/items。
     按「立刻搶」→ 收起直播 → 打開 SHOP → 按 SHOP 自己的那顆按鈕，走原本的購票／周邊付款流程（付款程式完全不動）。 */
  var SHOP_API = window.THE_SKY_SHOP_API || "https://the-sky-shop.anthonywen0693.workers.dev";
  var offerId = "", offerHidden = "", stockT = null, cdT = null, stock = null, offerPrice = 0, claimCb = null;
  /* ---------- V2-15（CÉON 11/25 選 C）：先搶、播完再付 ----------
     按「搶」→ 直播間幫你保留 1 份，人留在直播；直播結束後 30 分鐘內付款（原本的周邊結帳），沒付自動釋出。
     搶到的那一份記在這支手機（localStorage sky:liveRes），重新整理、關掉再開都還在；重新進直播時後台也會再給一次。 */
  var RES_KEY = "sky:liveRes", resK = "", resT = null, resAt = 0, resSyncAt = 0, endSeen = false;
  function resAll() { if (LIVE_OFF) return []; try { var a = JSON.parse(localStorage.getItem(RES_KEY) || "[]"); return Array.isArray(a) ? a.filter(function (x) { return x && x.rid && x.tok; }) : []; } catch (e) { return []; } }
  function resPut(a) { try { localStorage.setItem(RES_KEY, JSON.stringify(a.slice(-10))); } catch (e) {} }
  function resAdd(r) { var a = resAll().filter(function (x) { return x.rid !== r.rid; }); a.push(r); resPut(a); }
  function resDrop(rid) { resPut(resAll().filter(function (x) { return x.rid !== rid; })); }
  function resOf(pinId) { return resAll().filter(function (x) { return x.pin === pinId; })[0] || null; }
  function resPrice(r) { return r.live > 0 && r.live < r.base ? r.live : r.base; }
  function hhmm(t) { var d = new Date(t); return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function payRes(r) {
    try { sessionStorage.setItem("sky:liveoffer", JSON.stringify({ tok: r.tok, kind: "merch", ev: r.ev, k: r.k, live: resPrice(r), base: r.base, exp: Date.now() + 6 * 36e5, res: 1 })); } catch (e) {}
    goShop({ kind: "merch", ev: r.ev, k: r.k });
  }
  function onRes(m) {
    if (!resK || m.k !== resK) return; resK = ""; clearTimeout(resT);
    if (m.ok && m.r) {
      resAdd(m.r); resAt = Date.now(); paintOffer();
      if (!m.again) { try { if (navigator.vibrate) navigator.vibrate([10, 40, 10]); } catch (e) {} }
      banner("lv-res", m.again ? T("你已經搶到了", "You already have one") : T("搶到了！", "You got it!"), T("已經幫你保留 1 份。直播結束後 30 分鐘內付款就可以，現在繼續看直播。", "1 is saved for you. Pay within 30 minutes after the live ends. Keep watching."), 4600, false, "ok");
      return;
    }
    var why = { closed: T("已經結束了", "It has ended"), gone: T("搶完了", "All taken"), paid: T("你已經買過了", "You already bought it") }[m.why] || T("沒有搶成功", "Couldn't get it");
    banner("lv-res", why, m.why === "gone" ? T("有人沒付款的話會再釋出。", "It may come back if someone doesn't pay.") : m.why === "paid" ? T("每個人 1 份。", "One per person.") : T("等一下再試一次。", "Try again in a moment."), 3600);
    paintOffer();
  }
  /* 跟後台對一次：付款了、過期了的就從這支手機拿掉；直播價有變就更新。onDone(changed) */
  function resSync(onDone) {
    var a = resAll(); if (!a.length || Date.now() - resSyncAt < 8000) { if (onDone) onDone(false); return; }
    resSyncAt = Date.now();
    fetch(API + "/live/resinfo?room=" + ROOM, { method: "POST", cache: "no-store", credentials: "omit", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ toks: a.map(function (x) { return x.tok; }) }) }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok || !Array.isArray(d.list)) { if (onDone) onDone(false); return; }
      var st = {}, ch = false; d.list.forEach(function (x) { st[x.rid] = x; });
      var keep = resAll().filter(function (x) { var s2 = st[x.rid]; if (!s2 || s2.state !== "open") { ch = true; return false; } if ((s2.live || 0) !== (x.live || 0)) { x.live = s2.live || 0; ch = true; } return true; });
      if (ch) resPut(keep);
      if (onDone) onDone(ch);
    }).catch(function () { if (onDone) onDone(false); });
  }
  /* ---------- V2-16（CÉON 11/25）：直播推播（開播、開搶） ----------
     直播間簽好一則通知後，第一個看到的 App（或票務後台）幫忙把它轉交給推播後台；推播後台驗簽章才送，內容改不了。
     同一則只會交給一個人轉送（後台 20 秒內只給一個人領），送完回報。 */
  var PUSH_BASE = "https://the-sky-push.anthonywen0693.workers.dev", relayed = {};
  function postJSON(u, b) { return fetch(u, { method: "POST", cache: "no-store", credentials: "omit", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); }
  function pushRelay(pu) {
    if (!pu || !pu.id || relayed[pu.id]) return; relayed[pu.id] = 1;
    var again = function () { setTimeout(function () { delete relayed[pu.id]; }, 25000); };   /* 沒送完 → 25 秒後可以再試（那時後台才會再放出來） */
    setTimeout(function () {
      postJSON(API + "/live/pushclaim?room=" + ROOM, { id: pu.id }).then(function (c) {
        if (!c || !c.ok || !c.msg) return;
        var n = 0, last = null, step = function () { return postJSON(PUSH_BASE + "/live-notify", { msg: c.msg, sig: c.sig }).then(function (r) { last = r; if (r && r.ok && !r.done && ++n < 80) return step(); }); };
        return step().then(function () {
          if (last && last.ok && last.done) return postJSON(API + "/live/pushdone?room=" + ROOM, { id: pu.id, sum: { total: last.total || 0, sent: last.sent || 0, gone: last.gone || 0, failed: last.failed || 0 } });
          again();
        });
      }).catch(again);
    }, Math.random() * 2500);
  }
  /* 點推播通知、App 本來就開著 → Service Worker 叫頁面打開直播（會員直接進直播，其他人到 LIVE 分頁） */
  try { if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", function (e) {
    if (LIVE_OFF || !e.data || e.data.sky !== "open-live") return;
    var w = who(); if (w && w.ok && w.code) { if (!opened) open(); } else if (window.skyGo) window.skyGo("live");
  }); } catch (e) {}
  function pinNow() { var p = room && room.pin; if (!p || (p.endsAt && p.endsAt < Date.now())) return null; return p; }
  function paintOffer() {
    var box = $(".lv-pin"), p = pinNow(); paintBag();
    clearInterval(cdT); cdT = null;
    if (!p || offerHidden === p.id) { box.classList.remove("on"); box.textContent = ""; clearTimeout(stockT); stockT = null; offerId = p ? p.id : ""; return; }
    if (p.id === offerId && (p.livePrice || 0) !== offerPrice && opened) {   /* V2-11：同一張卡改價 → 提示 */
      if (p.livePrice > 0) { try { if (navigator.vibrate) navigator.vibrate([10, 40, 10]); } catch (e) {} banner("lv-offer", T("直播價 NT$", "Live price NT$") + p.livePrice + "！", p.title, 3200); }
      box.classList.remove("on"); void box.offsetWidth;
    }
    offerPrice = p.livePrice || 0;
    if (p.id !== offerId) {   /* 新的開搶：跳出來＋iOS 通知樣式提示 */
      var first = !!offerId || (Date.now() - (p.at || 0) < 15000); offerId = p.id; stock = null;
      if (first && opened) { try { if (navigator.vibrate) navigator.vibrate([10, 40, 10]); } catch (e) {} banner("lv-offer", p.kind === "link" ? T("Chance 分享了一個連結", "Chance shared a link") : p.kind === "gift" ? T("Chance 送禮了！", "Chance is giving gifts!") : T("開賣了！", "On sale now!"), p.title, 3200); }
      box.classList.remove("on"); void box.offsetWidth;
      loadStock();
    }
    box.textContent = "";
    var im = document.createElement("img"); im.alt = ""; im.src = p.img || (stock && stock.img) || "assets/images/avatar.jpg"; box.appendChild(im);
    var t = document.createElement("div"); t.className = "lv-pt";
    var b = document.createElement("b"); b.textContent = p.title; t.appendChild(b);
    var price = (stock && stock.price) || p.price, nt = function (n) { return "NT$" + Number(n).toLocaleString("en-US"); };
    if (p.livePrice > 0 && p.livePrice < price) {   /* V2-11 直播價：紅底「直播價」＋新價格＋劃掉的原價 */
      var pr2 = document.createElement("span"); pr2.className = "lv-pp";
      var tag = document.createElement("span"); tag.className = "lv-lp"; tag.textContent = T("直播價", "Live"); pr2.appendChild(tag);
      pr2.appendChild(document.createTextNode(nt(p.livePrice)));
      var was = document.createElement("s"); was.textContent = nt(price); pr2.appendChild(was); t.appendChild(pr2);
    } else if (price) { var pr = document.createElement("span"); pr.className = "lv-pp"; pr.textContent = nt(price); t.appendChild(pr); }
    var line = document.createElement("span"); line.className = "lv-pl";
    var left = stock ? stock.left : null, soldOut = !!(stock && stock.soldOut);
    if (p.kind === "gift") { left = null; soldOut = !(p.giftLeft > 0); line.textContent = soldOut ? T("送完了", "All gone") : T("剩 " + p.giftLeft + "／" + p.giftTotal + " 個", p.giftLeft + " of " + p.giftTotal + " left"); if (p.giftLeft > 0 && p.giftLeft <= 3) line.classList.add("hot"); }
    var mine = p.res ? resOf(p.id) : null;
    if (p.res) {
      if (mine && p.livePrice > 0 && (!mine.live || p.livePrice < mine.live)) { mine.live = p.livePrice; resAdd(mine); }   /* 搶到之後 Chance 又降價 → 照比較低的價錢 */
      left = null; soldOut = !mine && !(p.resLeft > 0);
      line.textContent = mine ? T("已幫你保留 1 份・播完再付", "Saved for you · pay after the live") : soldOut ? T("搶完了", "All taken") : T("剩 " + p.resLeft + "／" + p.resTotal + " 份・播完再付", p.resLeft + " of " + p.resTotal + " left · pay later");
      if (!mine && p.resLeft > 0 && p.resLeft <= 3) line.classList.add("hot");
    }
    if (p.kind === "gift" || p.res) {}
    else if (soldOut) line.textContent = T("已售完", "Sold out");
    else if (left != null && left < 9999) { line.textContent = (p.kind === "ticket" ? T("剩 ", "") + left + T(" 張", " left") : T("剩 ", "") + left + T(" 件", " left")); if (left <= 10) line.classList.add("hot"); }
    else if (p.sub) line.textContent = p.sub;
    if (p.endsAt) { var cd = document.createElement("span"); cd.className = "lv-pl hot"; t.appendChild(cd); var tick = function () { var ms = p.endsAt - Date.now(); if (ms <= 0) { paintOffer(); return; } var m = Math.floor(ms / 60000), sec = Math.floor(ms % 60000 / 1000); cd.textContent = T("限時 ", "Ends in ") + m + ":" + (sec < 10 ? "0" : "") + sec; }; tick(); cdT = setInterval(tick, 1000); }
    if (line.textContent) t.appendChild(line);
    box.appendChild(t);
    var go = document.createElement("button"); go.type = "button"; go.className = "lv-buy";
    go.textContent = p.kind === "link" ? T("打開", "Open") : p.kind === "gift" ? (soldOut ? T("送完了", "Gone") : T("送朋友", "Gift")) : p.res ? (mine ? T("去付款", "Pay") : soldOut ? T("搶完了", "Gone") : T("搶", "Grab")) : soldOut ? T("售完", "Sold out") : T("搶", "Buy");
    if (mine) go.classList.add("got");
    go.disabled = soldOut; go.addEventListener("click", function () { buyNow(p); }); box.appendChild(go);
    var x = document.createElement("button"); x.type = "button"; x.className = "lv-px"; x.textContent = "×"; x.setAttribute("aria-label", T("收起", "Hide"));
    x.addEventListener("click", function () { offerHidden = p.id; paintOffer(); }); box.appendChild(x);
    box.classList.add("on");
  }
  /* V2-12：購物袋。有商品卡時顯示 1；卡片被收起來時按購物袋再叫出來 */
  function paintBag() { var p = pinNow(), bag = $(".lv-bag"); bag.classList.toggle("has", !!p); }
  $(".lv-bag").addEventListener("click", function () {
    var p = pinNow();
    if (!p) { banner("lv-bag", T("現在沒有商品", "Nothing on sale right now"), T("Chance 開賣時，商品會出現在這裡。", "Items show up here when Chance starts selling."), 2800); return; }
    offerHidden = ""; offerId = offerId === p.id ? offerId : ""; paintOffer();
    var box = $(".lv-pin"); box.classList.remove("on"); void box.offsetWidth; box.classList.add("on");
  });
  function getJSON(u) { return fetch(u, { cache: "no-store", credentials: "omit" }).then(function (r) { return r.json(); }); }
  function loadStock() {
    clearTimeout(stockT); stockT = null;
    var p = pinNow(); if (!p || !opened || p.kind === "link" || p.kind === "gift") return;
    var pid = p.id, q;
    if (p.kind === "ticket") q = getJSON(API + "/ticket/events").then(function (d) {
      var e = (d.events || []).filter(function (x) { return x.id === p.ev; })[0]; if (!e) return null;
      var ts = e.tiers || [], left = e.left, minP = e.price;
      if (ts.length) { var open = ts.filter(function (t) { return t.onSale !== false; }); if (open.length && open.every(function (t) { return t.left != null; })) left = open.reduce(function (a, t) { return a + Number(t.left || 0); }, 0); }
      return { left: left, soldOut: left === 0, price: minP };
    });
    else if (p.kind === "merch") q = getJSON(API + "/ticket/merch?eventId=" + encodeURIComponent(p.ev)).then(function (d) {
      var it = d.merch && d.merch.items && d.merch.items[p.k]; if (!it) return null;
      return { left: it.left, soldOut: !(it.left > 0) || !(d.merch.onSale !== false), price: it.price, img: it.img };
    });
    else q = getJSON(SHOP_API + "/shop/items").then(function (d) {
      var it = (d.items || []).filter(function (x) { return !p.k || x.key === p.k; })[0]; if (!it) return null;
      return { left: it.left, soldOut: !!it.soldOut || it.onSale === false, price: it.price, img: it.img };
    });
    q.then(function (s2) {
      if (pid !== offerId) return;
      if (stock && s2 && stock.left != null && s2.left != null && s2.left < stock.left && stock.left < 9999) { var d = stock.left - s2.left; sysMsg(T("有人剛搶到 " + d + (p.kind === "ticket" ? " 張" : " 件"), "Someone just got " + d)); }   /* V2-12：剩下的數量變少 → 留言區跳一行 */
      stock = s2; paintOffer(); }, function () {}).then(function () { if (pid === offerId && opened) stockT = setTimeout(loadStock, 10000); });
  }
  /* ---------- V2-13：送 SIGNAL 給朋友 ---------- */
  var gs = $(".lv-gs"), gsIn = gs.querySelector("input"), gsGo = gs.querySelector(".go"), gsK = "";
  function openGift(p) {
    gs.querySelector("h3").textContent = p.title || T("送 SIGNAL 私訊頻道給朋友", "Gift SIGNAL to a friend");
    gs.querySelector("p").textContent = T("填朋友的 email，系統會把 SIGNAL 兌換碼直接寄給他。每個人只能送 1 次，送完為止。", "Enter your friend's email. We'll send them a SIGNAL code. One gift per person, while they last.");
    gsIn.placeholder = T("朋友的 email", "Friend's email"); gs.querySelector(".no").textContent = T("取消", "Cancel"); gsGo.textContent = T("送出", "Send"); gsGo.disabled = false;
    gs.classList.add("on"); setTimeout(function () { try { gsIn.focus(); } catch (e) {} }, 300);
  }
  function closeGift() { gs.classList.remove("on"); gsIn.blur(); gsK = ""; }
  gs.querySelector(".no").addEventListener("click", closeGift);
  gs.addEventListener("submit", function (e) {
    e.preventDefault();
    var to = (gsIn.value || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) { banner("lv-gift", T("email 好像不對", "Check the email"), T("請再確認一次朋友的 email。", "Please check your friend's email."), 2800); return; }
    gsK = "g" + Date.now().toString(36);
    if (!send({ t: "gift", to: to, k: gsK })) { banner("lv-gift", T("還沒連上", "Not connected"), T("等一下再送一次。", "Try again in a moment."), 2600); gsK = ""; return; }
    gsGo.disabled = true; gsGo.textContent = T("送出中…", "Sending…");
    setTimeout(function () { if (gsK) { gsK = ""; gsGo.disabled = false; gsGo.textContent = T("送出", "Send"); banner("lv-gift", T("沒有回應", "No response"), T("網路好像有點慢，等一下再試。", "The network seems slow. Try again."), 3000); } }, 12000);
  });
  function onGift(m) {
    if (!gsK || m.k !== gsK) return; gsK = ""; gsGo.disabled = false; gsGo.textContent = T("送出", "Send");
    if (m.ok) { closeGift(); gsIn.value = ""; try { if (navigator.vibrate) navigator.vibrate([10, 40, 10]); } catch (e) {} banner("lv-gift", T("送出了！", "Sent!"), m.mailed ? T("兌換碼已經寄到 " + m.to + "。", "The code was sent to " + m.to + ".") : T("兌換碼已經建立，但信寄不出去，我們會再補寄給 " + m.to + "。", "The code was made but the email failed. We'll resend it to " + m.to + "."), 4200, false, "ok"); return; }
    var why = { closed: T("送禮已經結束了", "The gift has ended"), email: T("email 好像不對", "Check the email"), self: T("要送給朋友喔", "Send it to a friend"), used: T("你已經送過了", "You've already sent one"), dup_to: T("這位朋友已經收到了", "Your friend already got one"), gone: T("送完了", "All gone"), fail: T("沒有送成功", "Couldn't send it") }[m.why] || T("沒有送成功", "Couldn't send it");
    var sub = { self: T("這份是送給還沒有 SIGNAL 的朋友。", "This is for a friend who doesn't have SIGNAL yet."), used: T("每個人只能送 1 次。", "One gift per person."), gone: T("下次直播再來搶！", "Catch the next one!"), fail: T("等一下再試一次。", "Try again in a moment.") }[m.why] || "";
    banner("lv-gift", why, sub, 3600);
    if (m.why === "used" || m.why === "gone" || m.why === "closed") closeGift();
  }

  function buyNow(p) {
    if (p.kind === "gift") { if (p.giftLeft > 0) openGift(p); return; }
    if (p.kind === "link") { try { window.open(p.url, "_blank", "noopener"); } catch (e) { location.href = p.url; } return; }
    if (p.res) {   /* V2-15：先搶、播完再付 */
      var mine = resOf(p.id);
      if (mine) { if (Date.now() - resAt < 1500) return;   /* 剛搶到的那一下連點，不要馬上被帶去付款 */ payRes(mine); return; }
      if (resK) return;
      resK = "r" + Date.now().toString(36);
      if (!send({ t: "res", k: resK })) { resK = ""; banner("lv-res", T("還沒連上", "Not connected"), T("等一下再搶一次。", "Try again in a moment."), 2600); return; }
      clearTimeout(resT); resT = setTimeout(function () { if (resK) { resK = ""; banner("lv-res", T("沒有回應", "No response"), T("網路好像有點慢，再按一次「搶」。", "The network seems slow. Tap Grab again."), 3200); } }, 8000);
      return;
    }
    try { sessionStorage.removeItem("sky:liveoffer"); } catch (e) {}
    if (p.livePrice > 0 && !buyNow.claimed) {   /* V2-11：有直播價 → 先跟直播室拿直播價憑證（等最多 3 秒；拿不到就照原價進去買） */
      var done = false, fin = function () { if (done) return; done = true; claimCb = null; buyNow.claimed = true; buyNow(p); buyNow.claimed = false; };
      claimCb = function (m) { if (m && m.ok && m.tok) { try { sessionStorage.setItem("sky:liveoffer", JSON.stringify({ tok: m.tok, kind: m.kind, ev: m.ev, k: m.k, live: m.live, base: m.base, exp: m.exp })); } catch (e) {} } fin(); };
      if (!send({ t: "claim" })) fin(); else setTimeout(fin, 3000);
      return;
    }
    goShop(p);
  }
  function goShop(p) {
    var sel = p.kind === "ticket" ? '[data-act="open-buy"][data-ev="' + p.ev + '"]' : p.kind === "merch" ? '[data-act="m-open-k"][data-k="' + p.k + '"]' : '[data-act="cxl-pack"]';
    if (opened) close(true);
    /* 等直播的「返回」紀錄退完再開 SHOP，不然 SHOP 剛打開的視窗會被那一次返回關掉 */
    setTimeout(function () {
      var nav = document.querySelector('.navbtn[data-screen="merch"]'); if (nav) nav.click();
      var t0 = Date.now();
      (function poll() {
        var root2 = document.getElementById("tk-root"), el = root2 && (root2.querySelector(sel) || (p.kind === "ticket" ? root2.querySelector('[data-act="open-buy"]') : null));
        if (el && !el.disabled && !el.classList.contains("disabled")) { el.click(); return; }
        if (Date.now() - t0 > 9000) { banner("lv-buy", T("已經幫你打開 SHOP", "SHOP is open"), T("在這一頁就能買，直播在 SIGNAL 頁右上角回得去。", "You can buy here. Go back to the live from the top right of SIGNAL."), 4200); return; }
        setTimeout(poll, 250);
      })();
    }, 450);
  }

  /* 影像：iPhone 用內建 HLS；電腦瀏覽器才載入 hls.js。
     第 2 階段（Cloudflare Stream）：還沒開播時網址會失敗 → 顯示「等待畫面」，每 6 秒再試一次；畫面一出來就自動播。 */
  var offT = null, offBox = $(".lv-offair"), vWait = "", vSeen = false, vAt = -1;
  /* 12/25（CÉON「一次修好」）：以前三種情況都寫「Chance 還沒開始」。
     load＝剛進來、畫面還在載入｜soon＝直播室開了、Chance 還沒推畫面｜cut＝播到一半斷了（縮成左上角一小條，不壓在臉上） */
  function vState(k) {
    if (vWait === k) return; vWait = k;
    offBox.classList.toggle("on", !!k); root.classList.toggle("vcut", k === "cut");
    if (k) offBox.querySelector("p").textContent = k === "load" ? T("載入畫面中…", "Loading video…") : k === "cut" ? T("畫面中斷，正在接回來", "Video lost. Reconnecting…") : T("Chance 還沒開始\n畫面一出來就會自動播放", "Chance hasn't started yet.\nIt will play as soon as the video comes in.");
  }
  function retryVideo() {
    clearTimeout(offT); offT = null;
    if (!hlsUrl || !opened) return;
    vState(vSeen ? "cut" : "soon");
    offT = setTimeout(function () { offT = null; var u = hlsUrl; if (!u || !opened) return; hlsUrl = ""; if (hls) { hls.destroy(); hls = null; } video.removeAttribute("src"); try { video.load(); } catch (e) {} playHls(u); }, 6000);
  }
  video.addEventListener("playing", function () { if (!hlsUrl) return; clearTimeout(offT); offT = null; vSeen = true; vState(""); });
  /* 只算「現在這個直播網址」的錯誤；按進直播那一下先解鎖播放（還沒有網址）留下的錯誤不算 */
  video.addEventListener("error", function () { if (hlsUrl && !hls && (video.currentSrc || "") === hlsUrl) retryVideo(); });
  video.addEventListener("ended", function () { if (hlsUrl) retryVideo(); });   /* 推流中斷（手機沒訊號、按了停止）→ 回到等待，重新推就接回來 */
  function playHls(url) {
    if (hlsUrl === url && !video.paused) return;
    hlsUrl = url; if (!vSeen && !vWait) vState("load");
    var go = function () { var p = video.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === "NotAllowedError") { video.muted = true; video.play().catch(function () {}); soundBtn.textContent = T("🔇 點一下開聲音", "🔇 Tap for sound"); soundBtn.classList.add("on"); } }); };
    /* 只有 iPhone／iPad／Mac Safari 用內建播放器（支援低延遲）；新版 Chrome 也說會播 HLS，但不支援低延遲、會慢 6 秒以上，所以改用 hls.js */
    if (/\.mp4$/.test(url)) { video.loop = true; if (video.getAttribute("src") !== url) video.src = url; go(); return; }   /* 示範直播：一支影片重複播 */
    var ua = navigator.userAgent, appleNative = /iPhone|iPad|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|Claude/.test(ua));
    if (appleNative && video.canPlayType("application/vnd.apple.mpegurl")) { if (video.getAttribute("src") !== url) video.src = url; go(); return; }
    loadHlsJs(function (H) {
      if (!H || !H.isSupported()) { video.src = url; go(); return; }
      if (hls) hls.destroy();
      hls = new H({ lowLatencyMode: true, maxLiveSyncPlaybackRate: 1.15, backBufferLength: 30 }); hls.loadSource(url); hls.attachMedia(video);
      hls.on(H.Events.MANIFEST_PARSED, go);
      hls.on(H.Events.ERROR, function (ev, d) { if (d && d.fatal) retryVideo(); });
    });
  }
  /* 追上直播：網路卡一下、切到背景再回來，畫面會越落越後面 → 落後超過 4 秒就跳到最新（留 1.5 秒緩衝） */
  setInterval(function () {
    if (!hlsUrl || !opened || document.hidden || video.paused) { vAt = -1; return; }
    if (vSeen && !offT) { if (video.currentTime === vAt) vState("cut"); else if (vWait === "cut") vState(""); }   /* 畫面停住超過 2 秒 → 說正在接回來；又動了就收掉 */
    vAt = video.currentTime;
    if (video.loop || !video.buffered.length) return;
    var end = video.buffered.end(video.buffered.length - 1);
    if (end - video.currentTime > 4) { try { video.currentTime = end - 1.5; } catch (e) {} }
  }, 2000);
  function stopVideo() { hlsUrl = ""; clearTimeout(offT); offT = null; vSeen = false; vAt = -1; vState(""); video.loop = false; try { video.pause(); } catch (e) {} if (hls) { hls.destroy(); hls = null; } video.removeAttribute("src"); try { video.load(); } catch (e) {} }
  var hlsJsP = null;
  function loadHlsJs(cb) {
    if (window.Hls) return cb(window.Hls);
    if (!hlsJsP) hlsJsP = new Promise(function (res) { var s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js"; s.onload = function () { res(window.Hls); }; s.onerror = function () { res(null); }; document.head.appendChild(s); });
    hlsJsP.then(cb);
  }
  soundBtn.addEventListener("click", function () { video.muted = false; video.play().catch(function () {}); soundBtn.classList.remove("on"); });

  /* ---------- 留言 ---------- */
  function addMsg(m, mine) {
    if (!m || (m.id && seen[m.id])) return; if (m.id) seen[m.id] = 1;
    var d = document.createElement("div"); d.className = "lv-m" + (m.artist ? " artist" : "") + (mine ? " me" : "") + (m.sys ? " sys" : "");
    if (m.n && !m.sys) { var bd = badgeEl(m.badge); if (bd) d.appendChild(bd); }   /* L27：有徽章的人名字旁邊畫記號 */
    if (m.n) { var b = document.createElement("b"); b.textContent = m.n + T("：", ": "); if (!m.artist) b.style.color = NAME_C[hashN(m.n) % NAME_C.length]; d.appendChild(b); if (!m.sys) noteName(m.n); }
    d.appendChild(document.createTextNode(m.x || ""));
    chat.appendChild(d);
    while (chat.children.length > 40) chat.removeChild(chat.firstChild);
  }
  /* V2-12：名字用固定的淺色（依名字算），一行一則「名字：內容」；最近留言的 3 個人顯示在右上 */
  var NAME_C = ["#FFD7A0", "#A8D8FF", "#FFB3C8", "#B8F2C8", "#D9C6FF", "#FFE58F", "#9EE6E6", "#FFC3A0"], AVA_C = ["#E0006E", "#7B61FF", "#00A3FF", "#00B37E", "#FF8A00", "#B8913F", "#FF4D6D", "#5C7CFA"], recentNames = [];
  function hashN(n) { var h = 0; n = String(n || "?"); for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return h; }
  function paintVav() {
    var box = $(".lv-vav"); box.textContent = "";
    recentNames.forEach(function (n) { var sp = document.createElement("span"); sp.style.background = AVA_C[hashN(n) % AVA_C.length]; sp.textContent = Array.from(n)[0] || "?"; box.appendChild(sp); });
  }
  function noteName(n) { if (!n) return; recentNames = recentNames.filter(function (x) { return x !== n; }); recentNames.unshift(n); recentNames = recentNames.slice(0, 3); paintVav(); }
  function sysMsg(t) { addMsg({ sys: 1, x: t }); }

  /* ---------- 愛心 ---------- */
  var HEARTS = ["❤️", "💛", "🤍", "💗"];
  var liveHearts = 0;
  function floatHeart(mine) {
    if (liveHearts > 24 || document.hidden) return; liveHearts++;
    var h = document.createElement("span"); h.className = "lv-h" + (mine ? " mine" : "");
    h.textContent = mine ? "❤️" : HEARTS[(Math.random() * HEARTS.length) | 0];
    h.style.setProperty("--x", Math.round(Math.random() * 60 - 40) + "px");
    h.style.setProperty("--d", (2 + Math.random() * 1.2).toFixed(2) + "s");
    h.addEventListener("animationend", function () { h.remove(); liveHearts--; });
    hearts.appendChild(h);
  }
  function tapHeart() {
    if (!room || room.status !== "live") return;
    try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) {}
    floatHeart(true); heartBuf++; myHearts++;
    room.hearts = (room.hearts || 0) + 1; $(".lv-ht").textContent = fmt(room.hearts);
    if (!heartT) heartT = setTimeout(flushHearts, 400);
  }
  function flushHearts() { heartT = null; if (!heartBuf) return; var n = heartBuf; heartBuf = 0; send({ t: "heart", n: n }); }

  /* ---------- L27（CÉON 12/09）：BL 粉絲版——點數、送禮、發光留言、守護榜、徽章 ----------
     規格：work/直播-BL點數-20261209/規格.md 第 3.3、4 節。點數只能由後台發，這裡沒有「買點數」。
     新訊息：give／shout（送出），gave／shout／shoutRead／board／bal／err（收到）。t:"gift" 是舊的「送 SIGNAL 給朋友」，不要搞混。 */
  var SVG_GIFT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5-3.5-5-1.2C7 8 9.5 8 12 8zM12 8c1.5-3 5-3.5 5-1.2C17 8 14.5 8 12 8z"/></svg>';
  var SVG_GEM = '<svg viewBox="0 0 24 24" fill="#1A140C"><path d="M7 3h10l4 6-9 12L3 9l4-6z"/></svg>';
  /* 特效圖（跟 fx-test.html、Figma「直播特效」同一份） */
  var FX_SVG = {
    crown: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="124" viewBox="0 0 200 124"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE7A3"/><stop offset=".55" stop-color="#E8C878"/><stop offset="1" stop-color="#A87C2A"/></linearGradient></defs><path d="M14 96 L6 26 L56 62 L100 6 L144 62 L194 26 L186 96 Z" fill="url(#g)" stroke="#7A5A1C" stroke-width="4" stroke-linejoin="round"/><rect x="12" y="92" width="176" height="26" rx="8" fill="url(#g)" stroke="#7A5A1C" stroke-width="4"/><circle cx="6" cy="26" r="9" fill="#FFE7A3" stroke="#7A5A1C" stroke-width="3"/><circle cx="100" cy="8" r="10" fill="#FFE7A3" stroke="#7A5A1C" stroke-width="3"/><circle cx="194" cy="26" r="9" fill="#FFE7A3" stroke="#7A5A1C" stroke-width="3"/><circle cx="100" cy="105" r="9" fill="#FE2C55" stroke="#7A5A1C" stroke-width="3"/><circle cx="58" cy="105" r="7" fill="#4FA3FF" stroke="#7A5A1C" stroke-width="3"/><circle cx="142" cy="105" r="7" fill="#4FA3FF" stroke="#7A5A1C" stroke-width="3"/></svg>',
    shades: '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="74" viewBox="0 0 220 74"><path d="M2 14 H218" stroke="#111" stroke-width="8" stroke-linecap="round"/><path d="M10 12 H96 Q100 12 99 18 L94 50 Q91 68 70 68 H36 Q16 68 12 50 L8 18 Q7 12 10 12 Z" fill="#141414" stroke="#E8C878" stroke-width="4"/><path d="M124 12 H210 Q213 12 212 18 L208 50 Q204 68 184 68 H150 Q129 68 126 50 L121 18 Q120 12 124 12 Z" fill="#141414" stroke="#E8C878" stroke-width="4"/><path d="M96 20 Q110 10 124 20" fill="none" stroke="#E8C878" stroke-width="5"/><path d="M24 24 L44 24 M24 34 L36 34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="M138 24 L158 24 M138 34 L150 34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>',
    kiss: '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="96" viewBox="0 0 140 96"><g fill="#D81E3A"><path d="M8 44 C14 26 34 12 52 18 C60 21 66 26 70 30 C74 26 80 21 88 18 C106 12 126 26 132 44 C116 40 100 42 84 44 C78 45 74 46 70 46 C66 46 62 45 56 44 C40 42 24 40 8 44 Z" opacity=".92"/><path d="M8 50 C24 46 42 48 58 50 C64 51 67 52 70 52 C73 52 76 51 82 50 C98 48 116 46 132 50 C122 72 98 88 70 88 C42 88 18 72 8 50 Z" opacity=".88"/></g><g stroke="#8E0F22" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".45"><path d="M40 24 L44 40 M54 22 L56 38 M86 22 L84 38 M100 24 L96 40 M32 56 L36 72 M48 58 L50 80 M62 60 L63 84 M78 60 L77 84 M92 58 L90 80 M108 56 L104 72"/></g><path d="M30 30 C38 24 46 23 52 25" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".35"/></svg>',
    clown: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="96" viewBox="0 0 160 96"><path d="M80 62 C60 48 34 50 22 66 C14 76 2 74 0 64 C8 84 34 86 52 78 C64 72 74 68 80 66 C86 68 96 72 108 78 C126 86 152 84 160 64 C158 74 146 76 138 66 C126 50 100 48 80 62 Z" fill="#2A1A10"/><circle cx="80" cy="30" r="26" fill="#FF3B3B" stroke="#B11212" stroke-width="3"/><circle cx="71" cy="21" r="8" fill="#fff" opacity=".75"/></svg>',
    hearts: '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="110" viewBox="0 0 140 110"><path d="M52 100s-40-24-48-48C-2 34 8 14 28 14c11 0 18 6 24 15 6-9 13-15 24-15 20 0 30 20 24 38-8 24-48 48-48 48z" fill="#FE2C55"/><path d="M104 62s-22-13-27-26c-3-10 2-21 14-21 6 0 10 3 13 8 3-5 7-8 13-8 12 0 17 11 14 21-5 13-27 26-27 26z" fill="#FF8FB1"/><path d="M22 30c4-6 10-8 15-7" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".5"/></svg>'
  };
  var FX_IMG = {};
  function fxSrc(fx) { return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(FX_SVG[fx] || FX_SVG.hearts); }
  function fxImg(fx) { if (!FX_IMG[fx]) { var im = new Image(); im.src = fxSrc(fx); FX_IMG[fx] = im; } return FX_IMG[fx]; }
  /* 後台還沒給目錄時先用規格第 2 節的預設值 */
  var CAT_DEF = { name: "點數", gifts: [
      { id: "hearts", label: "愛心雨", pts: 10, kind: "fly", fx: "hearts" }, { id: "shades", label: "墨鏡", pts: 50, kind: "face", fx: "shades" },
      { id: "clown", label: "鬼臉", pts: 50, kind: "face", fx: "clown" }, { id: "crown", label: "皇冠", pts: 100, kind: "face", fx: "crown" },
      { id: "kiss", label: "親親", pts: 200, kind: "face", fx: "kiss" }],
    shouts: [{ tier: 1, pts: 30, sec: 10 }, { tier: 2, pts: 100, sec: 30 }, { tier: 3, pts: 300, sec: 60 }], badges: [500, 2000, 5000] };
  var cat = CAT_DEF, catAt = 0, pts = { balance: null, spent: 0, badge: 0 }, gpTab = "gift", gpTier = 0, pend = {}, lastShout = 0, ptsMeAt = 0, pv = false, pvNick = "";
  var GIFT_EN = { hearts: "hearts", shades: "shades", clown: "a clown nose", crown: "a crown", kiss: "a kiss" };
  function PN() { return EN() ? "points" : (cat && cat.name) || "點數"; }
  function PQ(n) { var p = PN(); return n + " " + (p === "點數" ? "點" : p); }   /* 30 點 */
  function loadCat() {
    if (LIVE_OFF || Date.now() - catAt < 60000) return; catAt = Date.now();
    getJSON(API + "/live/catalog").then(function (d) {
      if (!d || !d.ok || !Array.isArray(d.gifts) || !d.gifts.length) return;
      cat = { name: d.name || CAT_DEF.name, gifts: d.gifts, shouts: Array.isArray(d.shouts) && d.shouts.length ? d.shouts : CAT_DEF.shouts, badges: Array.isArray(d.badges) && d.badges.length ? d.badges : CAT_DEF.badges };
      paintSheet();
    }).catch(function () { catAt = 0; });
  }
  function giftOf(id) { return (cat.gifts || []).filter(function (g) { return g.id === id; })[0] || null; }
  function tierOf(t) { return (cat.shouts || []).filter(function (s) { return Number(s.tier) === Number(t); })[0] || null; }
  /* 徽章：後台給 1～3（或給門檻數字），都換成 1～3 級 */
  function badgeLv(b) { b = Number(b) || 0; if (b <= 0) return 0; if (b <= 3) return Math.round(b); var bs = cat.badges || CAT_DEF.badges, lv = 0; for (var i = 0; i < bs.length; i++) if (b >= bs[i]) lv = i + 1; return Math.min(3, lv); }
  function badgeEl(b) { var lv = badgeLv(b); if (!lv) return null; var s = document.createElement("span"); s.className = "lv-bd b" + lv; s.innerHTML = SVG_GEM; s.setAttribute("role", "img"); s.setAttribute("aria-label", T(["", "銅", "銀", "金"][lv] + "徽章", ["", "Bronze", "Silver", "Gold"][lv] + " badge")); return s; }
  function nameLine(box, n, badge) { var bd = badgeEl(badge); if (bd) box.appendChild(bd); var b = document.createElement("b"); b.textContent = n || T("粉絲", "Fan"); box.appendChild(b); return b; }

  /* ---------- 12/25（CÉON「一次修好」）：禮物只有一顆鈕、一張面板 ----------
     面板是 Codex 的（channel/gifts.js 做的 .gift-sheet），這裡只在裡面加兩頁：「禮物」和「被看見的留言」。送出後面板都會自己收起來。
     舊的五款（愛心雨、墨鏡、鬼臉、皇冠、親親）不再出現在面板；收到別人送的還是會演（onGave 留著，3D 皇冠之後再放回來）。 */
  var sheet = null, sayBox = null, shTa = null, sayGo = null;
  function gemsOpen() { return pv; }   /* 三款寶石禮物還沒定點數 → 只有示範看得到；沒開放時面板只有「被看見的留言」，不會按了沒反應 */
  function closeSheet() { if (shTa) shTa.blur(); if (gpt && sheet && !sheet.hidden) gpt.dismiss(); }
  function buildSheet() {   /* Codex 的面板做好之後，加上兩頁的切換和「被看見的留言」 */
    sheet = root.querySelector(".gift-sheet"); if (!sheet || sayBox) return;
    var tabs = document.createElement("div"); tabs.className = "lv-gt"; tabs.setAttribute("role", "tablist");
    tabs.innerHTML = '<button type="button" role="tab" data-gt="gift">' + esc(T("禮物", "Gifts")) + '</button><button type="button" role="tab" data-gt="shout">' + esc(T("被看見的留言", "Be seen")) + "</button>";
    sheet.querySelector("header").insertAdjacentElement("afterend", tabs);
    sayBox = document.createElement("div"); sayBox.className = "lv-say"; sayBox.hidden = true;
    sayBox.innerHTML = '<textarea maxlength="60" enterkeyhint="done"></textarea><div class="lv-sh-cnt"></div><div class="lv-tiers"></div><p class="lv-sh-ex"></p><button type="button" class="lv-say-go"></button>';
    sheet.querySelector(".gift-choices").insertAdjacentElement("afterend", sayBox);
    shTa = sayBox.querySelector("textarea"); sayGo = sayBox.querySelector(".lv-say-go");
    shTa.placeholder = T("想讓 Chance 看到的話（60 字內）", "Something for Chance to see (60 max)"); shTa.setAttribute("aria-label", T("被看見的留言", "Be seen"));
    shTa.addEventListener("input", paintCnt);
    shTa.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); shTa.blur(); } });
    sayGo.addEventListener("click", sendShout);
    sheet.addEventListener("click", function (e) {
      var tb = e.target.closest("[data-gt]"); if (tb) { gpTab = tb.getAttribute("data-gt"); shTa.blur(); paintSheet(); return; }
      var tr = e.target.closest("[data-tier]"); if (tr) { gpTier = Number(tr.getAttribute("data-tier")); paintSheet(); }
    });
    $(".lv-stk").addEventListener("click", function () { closeBoard(); loadCat(); gpTab = "gift"; paintSheet(); });   /* 每次打開都從「禮物」開始 */
    paintSheet();
  }
  function paintSheet() {
    if (!sayBox) return;
    var gems = gemsOpen(), bal = pts.balance; if (!gems) gpTab = "shout";
    sheet.querySelector(".lv-gt").hidden = !gems;
    sheet.querySelectorAll("[data-gt]").forEach(function (b) { var on = b.getAttribute("data-gt") === gpTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    sheet.querySelector(".gift-choices").hidden = gpTab !== "gift"; sayBox.hidden = gpTab !== "shout";
    sheet.querySelector("header span").textContent = gpTab === "gift" ? T("示範・點數未定", "Demo · price TBD") : T("我的" + PN() + " ", "My points ") + (bal == null ? "—" : Number(bal).toLocaleString("en-US"));
    if (!tierOf(gpTier)) gpTier = cat.shouts[0] ? cat.shouts[0].tier : 0;
    sayBox.querySelector(".lv-tiers").innerHTML = cat.shouts.map(function (s) {
      return '<button type="button" class="lv-tier' + (Number(s.tier) === Number(gpTier) ? " on" : "") + (bal != null && bal < s.pts ? " poor" : "") + '" data-tier="' + esc(s.tier) + '"><b>' + esc(PQ(s.pts)) + '</b><span>' + esc(T("停 " + s.sec + " 秒", s.sec + " sec")) + '</span></button>';
    }).join("");
    var t = tierOf(gpTier);
    sayBox.querySelector(".lv-sh-ex").textContent = t ? T("金框留言會停在畫面最上面 " + t.sec + " 秒，大家都看得到，Chance 會看到。", "A gold message stays at the top for " + t.sec + " seconds. Everyone sees it, and Chance will too.") : "";
    paintCnt(); paintGo();
  }
  function paintCnt() { sayBox.querySelector(".lv-sh-cnt").textContent = Array.from(shTa.value || "").length + "／60"; }
  function busy() { for (var k in pend) if (pend[k]) return true; return false; }
  function paintGo() {
    if (!sayGo) return;
    var bal = pts.balance, t = tierOf(gpTier), poor = !!t && bal != null && bal < t.pts;
    sayGo.classList.toggle("poor", poor);
    sayGo.textContent = busy() ? T("送出中…", "Sending…") : poor ? T(PN() + "不夠", "Not enough points") : t ? T("送出・" + PQ(t.pts), "Send · " + PQ(t.pts)) : "";
  }
  function poorBanner() { banner("lv-pts", T(PN() + "不夠", "Not enough points"), T(PN() + "之後開放購買。", "Buying points opens later."), 3200); }
  function newRid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function addPend(rid) {
    pend[rid] = { kind: "shout", at: Date.now(), t: setTimeout(function () { if (!pend[rid]) return; delete pend[rid]; paintGo(); banner("lv-pts", T("沒有回應", "No response"), T("網路好像有點慢，等一下再試。", "The network seems slow. Try again."), 3000); }, 8000) };
    paintGo();
  }
  function endPend(rid, ok) {
    var p = pend[rid]; if (!p) return null; clearTimeout(p.t); delete pend[rid]; paintGo();
    if (ok) { shTa.value = ""; paintCnt(); closeSheet(); banner("lv-pts", T("送出了", "Sent"), T("你的金框留言排好了，Chance 會看到。", "Your gold message is in line. Chance will see it."), 2600, false, "ok"); }
    return p;
  }
  function sendShout() {
    if (busy()) return;
    if (!room || room.status !== "live") { banner("lv-pts", T("直播還沒開始", "Not live yet"), T("開播之後才能送。", "You can send once the live starts."), 2800); return; }
    var bal = pts.balance, t = tierOf(gpTier), x = (shTa.value || "").trim(); if (!t) return;
    if (!x) { banner("lv-pts", T("先寫一句話", "Write something first"), "", 2200); try { shTa.focus(); } catch (e) {} return; }
    if (Array.from(x).length > 60) { banner("lv-pts", T("最多 60 個字", "60 characters max"), "", 2400); return; }
    if (bal != null && bal < t.pts) { poorBanner(); return; }
    var wait = 10000 - (Date.now() - lastShout);
    if (wait > 0) { banner("lv-pts", T("金框留言 10 秒一則", "One gold message every 10 seconds"), T("再等 " + Math.ceil(wait / 1000) + " 秒。", "Wait " + Math.ceil(wait / 1000) + " more seconds."), 2400); return; }
    if (!nick()) { closeSheet(); startNaming(x, sendShout); return; }   /* 取好名字就接著送出這一則 */
    var rid = newRid("s");
    if (!send({ t: "shout", x: x, tier: t.tier, rid: rid })) { banner("lv-pts", T("還沒連上", "Not connected"), T("等一下再送一次。", "Try again in a moment."), 2600); return; }
    lastShout = Date.now(); addPend(rid);
    if (pv) setTimeout(function () { if (pv && opened) pvShout(t, x, rid); }, 350);
  }
  function onBal(m) {
    pts = { balance: Math.max(0, Number(m.balance) || 0), spent: Number(m.spent) || 0, badge: m.badge || 0 };
    /* 扣點成功：最早送出、還在等的那一筆算成功 */
    var first = null; for (var k in pend) if (pend[k] && (!first || pend[k].at < pend[first].at)) first = k;
    if (first) endPend(first, true);
    paintSheet(); paintTabPts();
  }
  var ERR = {
    no_points: function () { return [T(PN() + "不夠", "Not enough points"), T(PN() + "之後開放購買。", "Buying points opens later.")]; },
    too_fast: function (k) { return k === "shout" ? [T("金框留言 10 秒一則", "One gold message every 10 seconds"), T("等一下再送。", "Wait a moment.")] : [T("送太快了", "Too fast"), T("等一秒再送。", "Wait a second.")]; },
    not_live: function () { return [T("直播還沒開始", "Not live yet"), T("開播之後才能送禮。", "You can send gifts once the live starts.")]; },
    banned: function () { return [T("你目前不能留言", "You can't chat right now"), ""]; },
    bad_text: function () { return [T("這則留言不能送出", "This message can't be sent"), T("請換個說法，最多 60 個字。", "Please rephrase it, 60 characters max.")]; }
  };
  function onErrCode(m) {
    var p = m.rid ? endPend(m.rid, false) : null, f = ERR[m.code];
    var tx = f ? f(p && p.kind) : [T("沒有送成功", "Couldn't send it"), T("等一下再試一次。", "Try again in a moment.")];
    if (m.code === "no_points" && pts.balance != null) paintGo();
    banner("lv-pts", tx[0], tx[1], 3200);
  }

  /* 收到送禮：留言區一行＋特效（臉部特效排隊一個 8 秒；找不到臉 → 飛過畫面） */
  function onGave(m) {
    var g = giftOf(m.gift) || { label: m.gift || T("禮物", "a gift"), fx: m.fx || "hearts", kind: m.kind || "fly" };
    var fx = m.fx || g.fx || "hearts", kind = m.kind || g.kind || "fly";
    var d = document.createElement("div"); d.className = "lv-m gv";
    nameLine(d, m.n, m.badge); d.appendChild(document.createTextNode(T(" 送了" + g.label, " sent " + (GIFT_EN[g.id] || "a gift"))));
    var im = document.createElement("img"); im.alt = ""; im.src = fxSrc(fx); d.appendChild(im);
    chat.appendChild(d); while (chat.children.length > 40) chat.removeChild(chat.firstChild);
    if (m.n) noteName(m.n);
    if (document.hidden) return;
    if (kind === "face") { if (fxQ.length < 30) fxQ.push({ fx: fx }); runFx(); }
    else if (fx === "hearts") heartRain(); else flyGift(fx);
  }
  var fxQ = [], fxCur = null, fxDet = null, fxDetP = null, fxDetBad = false, fxCv = $(".lv-fxc"), fxCtx = fxCv.getContext("2d"), fxSm = null, flyN = 0;
  var FX_SEC = 8000;
  function loadDet() {
    if (fxDetP) return fxDetP;
    var V = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
    fxDetP = import(V + "/vision_bundle.mjs").then(function (vis) {
      return vis.FilesetResolver.forVisionTasks(V + "/wasm").then(function (files) {
        return vis.FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite", delegate: "CPU" }, runningMode: "VIDEO", minDetectionConfidence: 0.5 });
      });
    }).then(function (d) { fxDet = d; return d; }).catch(function () { fxDetBad = true; return null; });
    return fxDetP;
  }
  function runFx() {
    if (fxCur || !fxQ.length || !opened) return;
    fxCur = fxQ.shift(); fxCur.t0 = performance.now(); fxCur.seen = 0; fxCur.flew = false; fxSm = null;
    loadDet(); fxImg(fxCur.fx);
    requestAnimationFrame(fxLoop);
  }
  function fxClear() { fxCtx.clearRect(0, 0, fxCv.width, fxCv.height); }
  function fxLoop() {
    var c = fxCur; if (!c) { fxClear(); return; }
    var now = performance.now();
    if (now - c.t0 > FX_SEC || !opened) { fxClear(); fxCur = null; setTimeout(runFx, 400); return; }
    if (!c.flew) {
      var face = null;
      if (fxDet && video.readyState >= 2 && !video.paused && video.videoWidth) {
        try { var r = fxDet.detectForVideo(video, now); face = r && r.detections && r.detections[0] || null; } catch (e) { fxDetBad = true; }
      }
      if (face) { c.seen = now; drawFace(face, c.fx); }
      else if (c.seen && now - c.seen < 700) {}   /* 臉一下下沒抓到：特效先留著，不要閃 */
      else fxClear();
      /* 2.5 秒內都沒找到臉（程式載不到、畫面讀不到、鏡頭沒拍到臉）→ 改成飛過畫面 */
      if (!c.seen && (fxDetBad || now - c.t0 > 2500)) { c.flew = true; fxClear(); flyGift(c.fx); c.t0 = now - FX_SEC + 3800; }
    }
    requestAnimationFrame(fxLoop);
  }
  function drawFace(face, fx) {   /* 跟 fx-test.html 同一套算法：兩眼算大小和角度，跟著頭轉 */
    var W = fxCv.width = fxCv.clientWidth * (window.devicePixelRatio || 1), H = fxCv.height = fxCv.clientHeight * (window.devicePixelRatio || 1);
    fxCtx.clearRect(0, 0, W, H);
    var vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
    var P = function (k) { return { x: ox + k.x * vw * s, y: oy + k.y * vh * s }; };
    var kp = face.keypoints; if (!kp || kp.length < 4) return;
    var eR = P(kp[0]), eL = P(kp[1]), nose = P(kp[2]), chx = nose.x, chy = nose.y;
    if (kp.length >= 6) { var a = P(kp[4]), b = P(kp[5]), ear = Math.hypot(a.x - nose.x, a.y - nose.y) > Math.hypot(b.x - nose.x, b.y - nose.y) ? a : b; chx = nose.x + (ear.x - nose.x) * 0.55; chy = nose.y + (ear.y - nose.y) * 0.55; }
    var cur = { cx: (eR.x + eL.x) / 2, cy: (eR.y + eL.y) / 2, dist: Math.hypot(eL.x - eR.x, eL.y - eR.y), ang: Math.atan2(eL.y - eR.y, eL.x - eR.x), nx: nose.x, ny: nose.y, kx: chx, ky: chy };
    if (!fxSm) fxSm = cur; else for (var k in cur) fxSm[k] += (cur[k] - fxSm[k]) * 0.45;
    var im = fxImg(fx), sm = fxSm, w, h; if (!im.complete) return;
    fxCtx.save();
    if (fx === "crown") { w = sm.dist * 2.6; h = w * 124 / 200; fxCtx.translate(sm.cx, sm.cy); fxCtx.rotate(sm.ang); fxCtx.drawImage(im, -w / 2, -sm.dist * 1.15 - h, w, h); }
    else if (fx === "shades") { w = sm.dist * 2.35; h = w * 74 / 220; fxCtx.translate(sm.cx, sm.cy); fxCtx.rotate(sm.ang); fxCtx.drawImage(im, -w / 2, -h * 0.42, w, h); }
    else if (fx === "kiss") { w = sm.dist * 0.95; h = w * 96 / 140; fxCtx.translate(sm.kx, sm.ky + sm.dist * 0.42); fxCtx.rotate(sm.ang - 0.3); fxCtx.drawImage(im, -w / 2, -h / 2, w, h); }
    else if (fx === "clown") { w = sm.dist * 1.9; h = w * 96 / 160; fxCtx.translate(sm.nx, sm.ny); fxCtx.rotate(sm.ang); fxCtx.drawImage(im, -w / 2, -h * (30 / 96), w, h); }
    else { w = sm.dist * 2.2; h = w * 110 / 140; fxCtx.translate(sm.cx, sm.cy); fxCtx.drawImage(im, -w / 2, -sm.dist * 1.2 - h, w, h); }
    fxCtx.restore();
  }
  var flyBox = $(".lv-fly");
  function flyGift(fx) {
    if (flyN > 6) return; flyN++;
    var im = document.createElement("img"); im.className = "lv-fg"; im.alt = ""; im.src = fxSrc(fx);
    im.addEventListener("animationend", function () { im.remove(); flyN--; });
    flyBox.appendChild(im);
  }
  function heartRain() {
    if (flyBox.querySelectorAll(".lv-rain").length > 40) return;
    var H = ["❤️", "💗", "💖", "🤍", "💛"];
    for (var i = 0; i < 18; i++) (function (i) {
      setTimeout(function () {
        var h = document.createElement("span"); h.className = "lv-rain"; h.textContent = H[(Math.random() * H.length) | 0];
        h.style.left = Math.round(Math.random() * 92) + "%"; h.style.setProperty("--d", (2.4 + Math.random() * 1.4).toFixed(2) + "s"); h.style.setProperty("--r", Math.round(Math.random() * 60 - 30) + "deg");
        h.addEventListener("animationend", function () { h.remove(); });
        flyBox.appendChild(h);
      }, i * 90);
    })(i);
  }

  /* 發光留言：最上面一條金框，停 sec 秒，一則一則來；Chance 讀過 → 「Chance 看到了」 */
  var shQ = [], shCur = null, shT = null, shRead = {}, shBox = $(".lv-sh");
  function seenTag() { var s = document.createElement("span"); s.className = "lv-seen"; s.textContent = T("✓ Chance 看到了", "✓ Chance saw this"); return s; }
  function onShout(m) {
    if (!m || !m.id || seen["sh:" + m.id]) return; seen["sh:" + m.id] = 1;
    var t = tierOf(m.tier), sec = Math.max(3, Number(m.sec) || (t && t.sec) || 10);
    /* 留言區也留一行（金框留言停完之後還看得到） */
    var d = document.createElement("div"); d.className = "lv-m shm"; d.setAttribute("data-sh", m.id);
    var b = nameLine(d, m.n, m.badge); b.textContent += T("：", ": "); d.appendChild(document.createTextNode(m.x || ""));
    if (shRead[m.id]) d.appendChild(seenTag());
    chat.appendChild(d); while (chat.children.length > 40) chat.removeChild(chat.firstChild);
    if (m.n) noteName(m.n);
    shQ.push({ id: m.id, n: m.n, x: m.x, tier: Number(m.tier) || 1, sec: sec, badge: m.badge, pts: t ? t.pts : 0 });
    nextShout();
  }
  function nextShout() {
    if (shCur || !shQ.length || !opened) return;
    var s = shCur = shQ.shift();
    var c = document.createElement("div"); c.className = "lv-shc t" + Math.min(3, Math.max(1, s.tier)); c.setAttribute("data-sh", s.id);
    var n = document.createElement("div"); n.className = "lv-shn"; nameLine(n, s.n, s.badge);
    if (s.pts) { var p = document.createElement("span"); p.className = "lv-shp"; p.textContent = PQ(s.pts); n.appendChild(p); }
    c.appendChild(n);
    var x = document.createElement("div"); x.className = "lv-shx"; x.textContent = s.x || ""; c.appendChild(x);
    if (shRead[s.id]) c.appendChild(seenTag());
    var bar = document.createElement("i"); bar.className = "lv-shbar"; bar.style.animationDuration = s.sec + "s"; c.appendChild(bar);
    shBox.textContent = ""; shBox.appendChild(c);
    clearTimeout(shT); shT = setTimeout(function () { c.classList.add("out"); setTimeout(function () { if (shCur === s) { shCur = null; shBox.textContent = ""; nextShout(); } }, 360); }, s.sec * 1000);
  }
  function onShoutRead(m) {
    if (!m || !m.id || shRead[m.id]) return; shRead[m.id] = 1;
    Array.prototype.forEach.call(root.querySelectorAll('[data-sh="' + String(m.id).replace(/["\\]/g, "") + '"]'), function (el) { if (!el.querySelector(".lv-seen")) el.insertBefore(seenTag(), el.querySelector(".lv-shbar")); });
  }

  /* 守護榜：上方一排前 3 名（名字＋點數），點了展開 */
  var board = [], boardBtn = $(".lv-board"), boardList = $(".lv-bl");
  function onBoard(m) { board = Array.isArray(m.top) ? m.top.slice(0, 3) : []; paintBoard(); }
  function paintBoard() {
    boardBtn.textContent = ""; boardBtn.classList.toggle("on", board.length > 0);
    var bw = $(".lv-badge").offsetWidth; if (bw) boardBtn.style.left = (bw + 22) + "px";   /* 接在 LIVE／示範 標籤後面，英文字比較寬也不會碰到 */
    board.forEach(function (x, i) {
      var c = document.createElement("span"); c.className = "lv-bc";
      var r = document.createElement("i"); r.className = "r" + (i + 1); r.textContent = i + 1; c.appendChild(r);
      var e = document.createElement("em"); e.textContent = x.n || T("粉絲", "Fan"); c.appendChild(e);
      var p = document.createElement("span"); p.textContent = fmt(x.pts); c.appendChild(p);
      boardBtn.appendChild(c);
    });
    boardBtn.setAttribute("aria-label", T("守護榜，點了展開", "Top supporters, tap to open"));
    if (boardList.classList.contains("on")) paintBoardList();
    if (!board.length) closeBoard();
  }
  function paintBoardList() {
    boardList.innerHTML = "<h4>" + esc(T("守護榜・這一場", "Top supporters · this live")) + "</h4><p>" + esc(T("這一場花最多" + PN() + "的前 3 名。", "The 3 who spent the most points this live.")) + "</p>";
    board.forEach(function (x, i) {
      var r = document.createElement("div"); r.className = "lv-bl-r";
      var k = document.createElement("i"); k.className = "r" + (i + 1); k.textContent = i + 1; r.appendChild(k);
      var bd = badgeEl(x.badge); if (bd) r.appendChild(bd);
      var e = document.createElement("em"); e.textContent = x.n || T("粉絲", "Fan"); r.appendChild(e);
      var p = document.createElement("span"); p.textContent = PQ(Number(x.pts || 0).toLocaleString("en-US")); r.appendChild(p);
      boardList.appendChild(r);
    });
  }
  function closeBoard() { boardList.classList.remove("on"); }
  boardBtn.addEventListener("click", function () { if (boardList.classList.contains("on")) { closeBoard(); return; } paintBoardList(); boardList.classList.add("on"); });
  boardList.addEventListener("click", closeBoard);

  function blReset() {
    closeSheet(); closeBoard(); board = []; paintBoard(); shQ = []; shCur = null; clearTimeout(shT); shBox.textContent = ""; shRead = {};
    fxQ = []; fxCur = null; fxClear(); flyBox.textContent = ""; flyN = 0;
    if (gpt) gpt.clear(); if (cardView) cardView.close(true, false);
    for (var k in pend) { if (pend[k]) clearTimeout(pend[k].t); } pend = {};
  }

  /* LIVE 分頁：我的點數（沒在直播時就只顯示這個，不開送禮） */
  function ptsMe(force) {
    var w = who(); if (LIVE_OFF || !w || !w.ok || !w.email || !w.code) return;
    if (!force && Date.now() - ptsMeAt < 15000) return; ptsMeAt = Date.now();
    postJSON(API + "/pts/me", { email: w.email, code: w.code }).then(function (d) {
      if (!d || !d.ok) return;
      pts = { balance: Math.max(0, Number(d.balance) || 0), spent: Number(d.spent) || 0, badge: d.badge || 0 };
      paintSheet(); paintTabPts();
    }).catch(function () {});
  }
  function tabPtsHtml() {
    var w = who(); if (LIVE_OFF || !w || !w.ok || !w.code) return "";
    var bd = badgeLv(pts.badge);
    return '<div class="lt-pts">' + SVG_GIFT + '<div><b>' + esc(T("我的" + PN(), "My points")) + (bd ? "・" + esc(T(["", "銅", "銀", "金"][bd] + "徽章", ["", "Bronze", "Silver", "Gold"][bd] + " badge")) : "") + '</b>' + esc(T(PN() + "之後開放購買", "Buying points opens later")) + '</div><strong class="lt-ptn">' + (pts.balance == null ? "—" : Number(pts.balance).toLocaleString("en-US")) + '</strong></div>';
  }
  function paintTabPts() { var el = document.querySelector("#screen-live .lt-pts"); if (!el) return; var t = document.createElement("div"); t.innerHTML = tabPtsHtml(); if (t.firstChild) el.replaceWith(t.firstChild); }

  /* 只給測試站：後台 m111 還沒好之前，在這支手機上看畫面（不會送到後台、不會扣真的點數） */
  var PV_NAMES = [T("小晞", "Mia"), "Momo", T("阿澄", "Ella"), T("晴天", "Sunny"), "Yuki", T("小溫", "Wen")];
  function pvShout(t, x, rid) { pts.balance -= t.pts; pts.spent += t.pts; onBal({ balance: pts.balance, spent: pts.spent, badge: pts.badge }); onShout({ id: rid, n: nick() || T("我", "Me"), x: x, tier: t.tier, sec: t.sec, badge: pts.badge, at: Date.now() }); pvBoardAdd(nick() || T("我", "Me"), t.pts, pts.badge); }
  var pvTot = {};
  function pvBoardAdd(n, p, b) { pvTot[n] = { n: n, pts: ((pvTot[n] && pvTot[n].pts) || 0) + p, badge: b }; onBoard({ top: Object.keys(pvTot).map(function (k) { return pvTot[k]; }).sort(function (a, b) { return b.pts - a.pts; }).slice(0, 3) }); }

  /* ---------- 12/20 GPT 送禮版（CÉON 選定）：星吻 kiss、豆皮擊掌 paw、月光蝶 iris ----------
     動畫、寶石圖、音效、連送、月光蝶三連開花、送禮者全螢幕／其他人小卡、減少動態、紀念卡：都是 GPT 12/15 原版
     （channel/gifts.js、memento.js、card-view.js、live-gifts.css、jewels/），這裡不改它們。
     三款還沒定點數、還沒進後台的點數目錄：現在只有示範直播看得到，不送後台、不扣點，面板寫「示範・點數未定」。
     之後接點數：gemsOpen() 打開，送出改走 send({t:"give",…})，等後台的 gave 回來再呼叫 gpt.receive；扣點失敗不播。 */
  var gpt = null, gptP = null, charms = {}, gptAt = 0, gptWatched = false, cardView = null, cardTask = null, stateVersion = 0, GPT_V = "1";
  function loadGpt() {
    if (gptP) return gptP;
    var lk = document.createElement("link"); lk.rel = "stylesheet"; lk.href = "channel/live-gifts.css?v=" + GPT_V; document.head.appendChild(lk);
    var one = function (src) { return new Promise(function (res, rej) { var sc = document.createElement("script"); sc.src = src + "?v=" + GPT_V; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); };
    gptP = one("channel/gifts.js").then(function () { return Promise.all([one("channel/memento.js"), one("channel/card-view.js")]); }).then(function () {
      if (!gpt && window.ChanceGifts) { gpt = window.ChanceGifts(root, gptSend, T, function () { return charms; }, null); buildSheet(); }
      paintStk(); return gpt;
    }).catch(function () { gptP = null; return null; });
    return gptP;
  }
  function paintStk() {
    var b = $(".lv-stk"), live = !!(room && room.status === "live");
    b.hidden = !gpt; b.disabled = !live;
    if (gpt && !live) gpt.dismiss();
  }
  /* 示範：假裝後台 0.35 秒後確認，算一份、播特效（不送後台、不扣點、不進守護榜） */
  function gptSend(id) {
    if (!pv || !room || room.status !== "live") { banner("lv-fx", T("還沒開放", "Not open yet"), T("星吻、豆皮擊掌、月光蝶還在示範，點數還沒定。", "These gifts are a demo. Prices are not set yet."), 3000); return false; }
    setTimeout(function () { if (!pv || !gpt || !opened) return; charms[id] = (charms[id] || 0) + 1; gpt.refresh(); gpt.receive(id, nick() || T("我", "Me"), true, "me", null); }, 350);
    return true;
  }
  /* 示範：別的觀眾送（其他人看到的是小卡，不是全螢幕） */
  function gptGuest(id, n) {
    id = id || "iris"; n = Number(n) || 3;
    for (var i = 0; i < n; i++) setTimeout(function () { if (pv && gpt && opened) gpt.receive(id, "Luna", false, "pv-luna"); }, 300 + i * 900);
  }
  /* 12/25：手機存紀念卡 → 直接跳出 iPhone 的分享選單（裡面有「儲存影像」），不再跳下載視窗；電腦照舊下載 */
  var sharing = false;
  root.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".lv-download,.lv-card-tools a"), h = (a && a.getAttribute("href")) || "", f = null;
    if (e.defaultPrevented || !a || !a.download || h.indexOf("data:image/jpeg;base64,") !== 0 || !navigator.canShare || !window.matchMedia("(pointer:coarse)").matches) return;
    try { var bin = atob(h.slice(23)), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); f = new File([u], a.download, { type: "image/jpeg" }); if (!navigator.canShare({ files: [f] })) return; } catch (x) { return; }
    e.preventDefault(); if (sharing) return; sharing = true;
    navigator.share({ files: [f] }).catch(function (x) {
      if (x && x.name === "AbortError") return;   /* 自己按取消：不用說 */
      var d = document.createElement("a"); d.href = h; d.download = a.download; d.click();
    }).then(function () { sharing = false; });
  });
  /* 結束畫面的紀念卡（GPT 原版做法：卡上沒有暱稱、留言、直播截圖；件數只寫在卡外面） */
  function makeCard(version) {
    var options = { startedAt: gptAt, counts: Object.assign({}, charms), en: EN() };
    var slot = stateBox.querySelector(".lv-keepsake");
    function current() { return opened && version === stateVersion; }
    function available() { return current() && !!room && room.status === "ended"; }
    var draw = function () {
      if (!current()) return;
      if (cardView) cardView.loading();
      slot.textContent = T("正在製作紀念卡…", "Creating your card…");
      if (!cardTask) cardTask = window.ChanceMemento.create(options);
      cardTask.then(function (card) {
        if (!current()) return;
        var img = document.createElement("img"), link = document.createElement("a");
        img.alt = card.alt || T("成晞的直播紀念卡", "Chance live keepsake"); img.src = card.href;
        link.className = "lv-download cl-primary"; link.href = card.href; link.download = card.filename;
        link.textContent = T("儲存紀念卡", "Save keepsake");
        link.onclick = function (e) { if (!available()) e.preventDefault(); };
        if (!cardView && window.ChanceCardView) cardView = window.ChanceCardView(root, T, function () {});
        var preview = cardView ? cardView.bind(stateBox, img, link, card.spots, available) : img;
        slot.textContent = ""; slot.append(preview, link);
        if (gpt) gpt.recap(slot, options.counts);
      }).catch(function () {
        if (!current()) return;
        cardTask = null; if (cardView) cardView.close(true, false);
        var again = document.createElement("button"); again.type = "button"; again.textContent = T("重新製作紀念卡", "Retry keepsake"); again.onclick = draw;
        slot.textContent = ""; slot.appendChild(again);
      });
    };
    draw();
  }

  /* ---------- 連線 ---------- */
  function send(o) { if (ws && ws.readyState === 1) { try { ws.send(JSON.stringify(o)); return true; } catch (e) {} } return false; }
  function connect() {
    clearTimeout(retryT); retryT = null;
    if (!opened || denied || pv) return;
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    var w = who();
    if (!w || !w.ok || !w.email || !w.code) { denied = true; showState("signal", "nocred"); return; }
    var sock; try { sock = new WebSocket(WS_URL); } catch (e) { return retry(); }
    ws = sock; lastRx = Date.now();
    sock.onopen = function () { if (ws !== sock) return; sock.send(JSON.stringify({ t: "hello", e: w.email, c: w.code, n: nick() })); };
    sock.onmessage = function (ev) { if (ws !== sock) return; lastRx = Date.now(); var m; try { m = JSON.parse(ev.data); } catch (e) { return; } onMsg(m); };
    sock.onclose = function () { if (ws !== sock) return; ws = null; if (opened && !denied) retry(); };
    sock.onerror = function () {};
  }
  function retry() {
    if (!opened || denied || retryT) return;
    tries++;
    if (tries >= 2 && !netBanner) netBanner = banner("lv-net", T("連線中斷", "Connection lost"), T("正在重新連線…", "Reconnecting…"), 0, true);
    var wait = Math.min(10000, 800 * Math.pow(2, Math.min(tries - 1, 4))) + Math.random() * 400;
    retryT = setTimeout(connect, wait);
  }
  function onMsg(m) {
    if (pv && (m.t === "hi" || m.t === "room" || m.t === "deny")) return;   /* 測試預覽中：不讓後台的狀態蓋掉 */
    if (m.t === "hi") {
      var wasRetry = tries > 0; tries = 0;
      if (netBanner) { netBanner.set(T("已重新連上", "Reconnected"), "", false); netBanner.arm(1500); netBanner = null; }
      me = m.me; room = m.room;
      if (Array.isArray(m.mine)) m.mine.forEach(function (r) { if (r && r.rid && r.tok) resAdd(r); });   /* V2-15：我搶到、還沒付的 */
      if (!wasRetry) chat.innerHTML = "";
      (m.recent || []).forEach(function (x) { addMsg(x, false); });
      $(".lv-v").textContent = fmt(m.viewers); $(".lv-vt").textContent = T(" 人在看", " watching");
      paintRoom();
      return;
    }
    if (m.t === "deny") { if (m.why === "timeout") return;   /* 打招呼太晚被後台關掉（手機剛開 App 很忙）：不是不給看，連線斷了會自動重連 */
      denied = true; stopVideo(); showState("signal", "server"); return; }
    if (m.t === "v") { $(".lv-v").textContent = fmt(m.n); if (room && m.tot > (room.hearts || 0)) { room.hearts = m.tot; $(".lv-ht").textContent = fmt(m.tot); } return; }
    if (m.t === "h") {
      var others = Math.max(0, m.n - myHearts); myHearts = Math.max(0, myHearts - m.n);
      for (var i = 0; i < Math.min(others, 8); i++) setTimeout(function () { floatHeart(false); }, i * 110);
      if (room && m.tot > (room.hearts || 0)) { room.hearts = m.tot; $(".lv-ht").textContent = fmt(m.tot); }
      return;
    }
    if (m.t === "m") { addMsg(m.m, !!m.mine); if (m.mine && sending === m.k) doneSending(true); return; }
    if (m.t === "me") { me = m.me; if (nameWait) { var go = nameWait; nameWait = null; clearTimeout(nameT); go(); } return; }
    if (m.t === "room") { room = m.room; paintRoom(); if (room && room.push) pushRelay(room.push); return; }
    if (m.t === "claim") { if (claimCb) claimCb(m); return; }
    if (m.t === "gift") { onGift(m); return; }   /* 舊的：送 SIGNAL 給朋友 */
    if (m.t === "bal") { onBal(m); return; }   /* L27：BL 粉絲版 */
    if (m.t === "gave") { onGave(m); return; }
    if (m.t === "shout") { onShout(m); return; }
    if (m.t === "shoutRead") { onShoutRead(m); return; }
    if (m.t === "board") { onBoard(m); return; }
    if (m.t === "res") { onRes(m); return; }
    if (m.t === "respaid") { resDrop(m.rid); paintOffer(); banner("lv-res", T("付款成功", "Payment received"), T("你搶到的那一份已經完成付款。", "Your saved item is paid."), 3600, false, "ok"); return; }
    if (m.t === "j") { if (m.n && Date.now() - (onMsg.joinAt || 0) > 1500) { onMsg.joinAt = Date.now(); sysMsg(m.n + T(" 進入直播間", " joined")); } return; }   /* V2-12：進入直播間（最多 1.5 秒一行，人多不洗版） */
    if (m.t === "err") {
      if (m.code) { onErrCode(m); return; }
      if (sending && m.k === sending) doneSending(false);
      var msg = { slow: T("留言太快了，等 3 秒再送", "Too fast. Wait 3 seconds."), long: T("一則最多 80 個字", "80 characters max"), banned: T("你目前不能留言", "You can't chat right now"), closed: T("直播已經結束了", "The live has ended") }[m.why];
      if (msg) banner("lv-err", msg, "", 2600);
    }
  }

  /* ---------- 送出留言 ---------- */
  /* 送出中不鎖輸入框（鎖了 iPhone 鍵盤會收起來）；只擋重複送出。成功才清掉，失敗留著讓他改 */
  function doneSending(ok) { sending = null; clearTimeout(doneSending.t); if (ok) { input.value = ""; root.classList.remove("typing"); } }
  function say(text) {
    var k = "k" + Date.now().toString(36);
    if (!send({ t: "say", x: text, k: k })) { banner("lv-err", T("還沒連上，等一下再送", "Not connected yet"), "", 2400); return; }
    sending = k;
    clearTimeout(doneSending.t); doneSending.t = setTimeout(function () { if (sending === k) doneSending(false); }, 8000);
  }
  /* 還沒取名字：第一次送出時先取名字，取好就自動送出剛剛那句（名字規則跟歌曲留言一樣，也一起存進帳號）。
     12/25（CÉON「一次修好」）：打好的那句一直留在打字框上面看得到；沒取名字就離開（按 ×、返回）會放回打字框，不會不見。 */
  var naming = false, pendingText = "", nameThen = null, nameWait = null, nameT = null, nnBox = $(".lv-nn");
  function startNaming(text, then) {   /* then：不是一般留言（金框留言）時，取好名字接著做什麼 */
    naming = true; pendingText = text; nameThen = then || null;
    nnBox.querySelector("b").textContent = T("先取個名字，取好就送出這句：", "Pick a name first, then this goes out:");
    nnBox.querySelector("span").textContent = text; nnBox.querySelector("button").setAttribute("aria-label", T("取消", "Cancel"));
    nnBox.classList.remove("no"); nnBox.hidden = false; root.classList.remove("typing"); root.classList.add("naming");
    input.value = ""; input.maxLength = 12; input.placeholder = T("你的名字，12 字內", "Your name, 12 max");
    try { input.focus(); } catch (e) {}
  }
  function stopNaming(giveBack) {   /* giveBack：沒取名字就離開 → 那句放回原本的地方 */
    if (!naming) return;
    var text = pendingText, then = nameThen; naming = false; pendingText = ""; nameThen = null;
    nnBox.hidden = true; root.classList.remove("naming"); input.maxLength = 80;
    input.value = then ? "" : text; root.classList.toggle("typing", !!input.value); input.placeholder = T("說點什麼…", "Say something…");
    if (giveBack && then) { input.blur(); $(".lv-stk").click(); gpTab = "shout"; paintSheet(); }   /* 金框留言：回到那一頁，字還在 */
  }
  nnBox.querySelector("button").addEventListener("click", function () { var chatting = !nameThen; stopNaming(true); if (chatting) try { input.focus(); } catch (e) {} });
  $(".lv-bar").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = (input.value || "").trim(); if (sending || nameWait) return;
    if (naming) {
      if (!text) { nnBox.classList.remove("no"); void nnBox.offsetWidth; nnBox.classList.add("no"); try { input.focus(); } catch (e2) {} return; }   /* 名字空白：提示晃一下，那句還在 */
      var v = Array.from(text).slice(0, 12).join(""), t0 = pendingText, then = nameThen;
      if (pv) pvNick = v;
      else { try { localStorage.setItem(NICK_KEY, v); if (window.skyAcct && window.skyAcct.touch) window.skyAcct.touch("nick"); } catch (e2) {} }
      stopNaming(false);   /* 那句先放回打字框：送成功才清掉 */
      nameWait = then || function () { say(t0); };
      if (!send({ t: "name", n: v })) { nameWait = null; banner("lv-err", T("還沒連上，等一下再送", "Not connected yet"), "", 2400); return; }
      clearTimeout(nameT); nameT = setTimeout(function () { nameWait = null; }, 8000);
      return;
    }
    if (!text) return;
    if (Array.from(text).length > 80) { banner("lv-err", T("一則最多 80 個字", "80 characters max"), "", 2400); return; }
    if (!nick()) { startNaming(text); return; }
    say(text);
  });
  input.addEventListener("input", function () { root.classList.toggle("typing", !!input.value.trim()); });
  /* 愛心要能連按：手指一碰就算（click 在 iPhone 連點時會被當成雙擊吃掉） */
  var hb = $(".lv-heart");
  if (window.PointerEvent) hb.addEventListener("pointerdown", function (e) { if (e.button > 0) return; e.preventDefault(); tapHeart(); });
  else hb.addEventListener("touchstart", function (e) { e.preventDefault(); tapHeart(); }, { passive: false });
  hb.addEventListener("click", function (e) { e.preventDefault(); if (e.detail === 0) tapHeart(); });   /* 鍵盤（Enter／空白鍵）按愛心 */
  $(".lv-x").addEventListener("click", function () { close(true); });
  stateBox.addEventListener("click", function (e) {
    var pr = e.target.closest("[data-lv=payres]");
    if (pr) { var r = resAll().filter(function (x) { return x.rid === pr.getAttribute("data-rid"); })[0]; if (r) payRes(r); return; }
    if (e.target.closest("[data-lv=close]")) close(true);
  });

  /* iPhone 鍵盤：底列、留言、面板一起往上，不被鍵盤蓋住；iPhone 會把整頁往上推，通知也跟著貼回看得到的最上面 */
  function vvFit() {
    if (!opened || !window.visualViewport) return;
    var vv = window.visualViewport, k = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)), up = window.innerHeight - vv.height > 120;
    if (k !== kb) { kb = k; root.style.setProperty("--lv-kb", k + "px"); }
    root.style.setProperty("--lv-vh", Math.round(vv.height) + "px"); root.classList.toggle("keyboard", up);
    document.body.style.setProperty("--lv-vt", Math.round(vv.offsetTop) + "px"); document.body.classList.toggle("lv-kb", up);
  }
  if (window.visualViewport) { window.visualViewport.addEventListener("resize", vvFit); window.visualViewport.addEventListener("scroll", vvFit); }

  /* 開、關 */
  function open(how) {
    var demo = how === "demo"; if (opened) return;
    if (LIVE_OFF && !demo) { if (window.skyGo) window.skyGo("live"); return; }   /* 這一頁還沒有真的直播 */
    opened = true; paintEntry(); denied = false; offerId = ""; tries = 0; seen = {}; me = null; room = null; myHearts = 0;
    $(".lv-send").textContent = T("送出", "Send"); input.placeholder = T("說點什麼…", "Say something…");
    $(".lv-name").textContent = T("成晞 Chance", "CHANCE"); $(".lv-badge").textContent = demo ? T("示範", "DEMO") : "LIVE"; $(".lv-dend").textContent = T("結束示範", "End demo");
    [[".lv-x", "關閉", "Close"], [".lv-stk", "禮物", "Gifts"], [".lv-heart", "愛心", "Heart"], [".lv-bag", "商品", "Product"], [".lv-board", "守護榜", "Top fans"]].forEach(function (a) { $(a[0]).setAttribute("aria-label", T(a[1], a[2])); });
    chat.innerHTML = ""; root.classList.toggle("demo", demo); root.classList.add("on"); document.body.style.overflow = "hidden";
    pv = demo; pvNick = ""; pvTot = {}; blReset(); loadCat(); paintSheet(); loadGpt();
    charms = {}; cardTask = null; gptAt = 0; gptWatched = false; paintStk();
    showState("wait");
    try { if (window.skyLivePauseMusic) window.skyLivePauseMusic(); } catch (e) {}
    video.muted = false; try { var p = video.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}   /* 在按下去的那一下先解鎖播放，之後拿到網址才能有聲音 */
    var back = function () { if (naming) { stopNaming(true); try { window.SKY_BACK.push("live", back); } catch (e) {} } else close(false); };   /* 取名字時按返回：只離開取名字，不離開直播 */
    try { window.SKY_BACK.push("live", back); } catch (e) {}
    clearInterval(pingT);
    if (demo) { startDemo(); return; }
    connect();
    pingT = setInterval(function () {
      if (!opened) return;
      if (ws && ws.readyState === 1) {
        if (Date.now() - lastRx > 16000) { try { ws.close(); } catch (e) {} ws = null; retry(); return; }   /* 背景回來時連線可能已經默默斷了：16 秒沒收到東西就重連 */
        send({ t: "ping" });
      }
    }, 8000);
  }
  function close(viaUi) {
    if (!opened) return;
    opened = false; closeGift(); blReset(); stopDemo(); pv = false; clearTimeout(stockT); stockT = null; clearInterval(cdT); stopNaming(false); nameWait = null; clearTimeout(nameT); clearInterval(pingT); clearTimeout(retryT); retryT = null; flushHearts();
    if (ws) { var w = ws; ws = null; try { w.close(1000); } catch (e) {} }
    if (netBanner) { netBanner.hide(); netBanner = null; }
    stopVideo(); soundBtn.classList.remove("on");
    root.classList.remove("on", "typing", "keyboard", "demo"); document.body.classList.remove("lv-kb"); kb = 0; root.style.removeProperty("--lv-kb"); input.value = ""; input.blur();
    document.body.style.overflow = ""; paintEntry();
    if (viaUi) try { window.SKY_BACK.done("live"); } catch (e) {}
    if (/(^#|&)live\b/.test(location.hash)) try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () {
    if (!opened || document.hidden) return;
    if (pv) { if (hlsUrl && video.paused) video.play().catch(function () {}); return; }
    if (!ws || ws.readyState > 1 || Date.now() - lastRx > 12000) { if (ws) { try { ws.close(); } catch (e) {} ws = null; } tries = 0; connect(); }
    if (hlsUrl && video.paused) video.play().catch(function () {});
  });
  window.addEventListener("online", function () { if (opened && (!ws || ws.readyState > 1)) { clearTimeout(retryT); retryT = null; connect(); } });

  /* ---------- 示範直播（只有測試頁）----------
     不連後台、不送登入資料、不扣點，名字也不存；留言、送禮、金框留言都在這支手機上演一遍。影片是網站上原本就公開的封面。
     右上「結束示範」→ 看下播畫面和紀念卡。 */
  var demoT = [], DEMO_CHAT = [["Momo", "來了來了！", "Here at last!"], [T("小晞", "Mia"), "今天的聲音好溫柔", "Your voice is so soft tonight"], ["Yuki", "燈光好美", "The lights look lovely"], [T("阿澄", "Ella"), "可以再唱一次副歌嗎", "Sing the chorus again, please"], [T("晴天", "Sunny"), "剛下班就趕回來看", "Rushed home from work for this"], ["Momo", "豆皮今天有來嗎", "Is Tofu here today?"], [T("小溫", "Wen"), "第一次看直播，好緊張", "My first live. So nervous"], ["Yuki", "月光蝶好漂亮", "The moon butterfly is so pretty"]];
  function later(ms, fn) { demoT.push(setTimeout(function () { if (pv && opened && room && room.status === "live") fn(); }, ms)); }
  function stopDemo() { demoT.forEach(clearTimeout); demoT = []; }
  function startDemo() {
    ws = { readyState: 1, close: function () {}, send: function (str) {
      var o = JSON.parse(str);
      if (o.t === "say") later(250, function () { onMsg({ t: "m", mine: 1, k: o.k, m: { id: o.k, n: nick(), x: o.x } }); });
      if (o.t === "name") later(200, function () { onMsg({ t: "me", me: { name: o.n } }); });
    } };
    me = {}; gptAt = Date.now(); gptWatched = true;
    room = { status: "live", title: T("示範直播", "Demo live"), hearts: 134, startedAt: gptAt, hls: "assets/video/cover.mp4" };
    $(".lv-v").textContent = "128"; $(".lv-vt").textContent = T(" 人在看", " watching"); paintRoom(); onBal({ balance: 1200, spent: 0, badge: 0 });
    for (var i = 0; i < 16; i++) (function (c, at) { later(at, function () { addMsg({ n: c[0], x: T(c[1], c[2]) }); }); })(DEMO_CHAT[i % DEMO_CHAT.length], 900 + i * 4200);
    later(9000, function () { gptGuest("paw", 1); }); later(24000, function () { gptGuest("iris", 3); });
  }
  $(".lv-dend").addEventListener("click", function () { if (!pv || !room) return; stopDemo(); if (naming) stopNaming(false); input.value = ""; input.blur(); root.classList.remove("typing"); room.status = "ended"; paintRoom(); });

  /* ---------- SIGNAL 頁的入口（直播中才出現） ---------- */
  var entry = document.createElement("button"); entry.type = "button"; entry.id = "lv-entry";
  entry.innerHTML = "<i></i>LIVE";
  entry.setAttribute("aria-label", T("直播中，進入直播", "Live now. Watch"));
  entry.addEventListener("click", function () {
    var w = who();
    if (!w || !w.ok || !w.code) { banner("lv-lock", T("直播是給 SIGNAL 會員看的", "This live is for SIGNAL members"), T("有 SIGNAL 私訊頻道（或全解鎖方案）就能看。", "Join the SIGNAL channel (or the full unlock plan) to watch."), 4200); return; }
    open();
  });
  /* ---------- V2-14：LIVE 分頁＋全 App 的開播狀態（每 30 秒問一次 /live/info） ---------- */
  var infoT = null, isLive = false, info = null, cdTab = null, REMIND_K = "sky:liveRemind";
  function onSignal() { var sm = document.getElementById("screen-mood"); return !!(sm && sm.classList.contains("active")); }
  function onTab() { var sl = document.getElementById("screen-live"); return !!(sl && sl.classList.contains("active")); }
  function paintEntry() { entry.classList.toggle("on", isLive && onSignal() && !opened); document.body.classList.toggle("sky-live-on", isLive); }
  function remindGet() { try { return localStorage.getItem(REMIND_K) || ""; } catch (e) { return ""; } }
  function remindSet(v) { try { if (v) localStorage.setItem(REMIND_K, v); else localStorage.removeItem(REMIND_K); } catch (e) {} }
  function pollInfo() {
    clearTimeout(infoT);
    if (!document.hidden && !LIVE_OFF) fetch(API + "/live/info?room=" + ROOM, { cache: "no-store", credentials: "omit" }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok || !d.room) return;
      var was = isLive; info = d; isLive = d.room.status === "live"; paintEntry();
      if (d.room.push) pushRelay(d.room.push);   /* V2-16 */
      if (was && !isLive && !opened && !endSeen && resAll().length && window.skyBanner) window.skyBanner({ id: "lv-res", title: T("直播結束了，你搶到的還沒付款", "The live ended. You still need to pay"), body: T("30 分鐘內付款，點這裡去付。", "Pay within 30 minutes. Tap here."), ms: 9000, onTap: function (api) { api.hide(); if (window.skyGo) window.skyGo("live"); } });   /* V2-15 */
      /* 有按「開播時提醒我」→ 開播的那一刻（App 開著時）跳 iOS 樣式通知，點了直接進直播 */
      if (isLive && !was && remindGet() && remindGet() !== String(d.room.startedAt || "")) {
        remindSet(String(d.room.startedAt || "1"));
        if (window.skyBanner && !opened) window.skyBanner({ id: "lv-remind", title: T("Chance 開播了！", "Chance is live!"), body: T("點這裡進直播", "Tap to watch"), ms: 9000, onTap: function (api) { api.hide(); open(); } });
      }
      if (onTab()) renderTab();
    }).catch(function () {});
    paintEntry();
    infoT = setTimeout(pollInfo, onTab() ? 15000 : 30000);
  }
  var WK = ["日", "一", "二", "三", "四", "五", "六"], WKE = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function fmtNext(t) { var d = new Date(t), hh = ("0" + d.getHours()).slice(-2), mm = ("0" + d.getMinutes()).slice(-2); return EN() ? (d.getMonth() + 1) + "/" + d.getDate() + " (" + WKE[d.getDay()] + ") " + hh + ":" + mm : (d.getMonth() + 1) + "/" + d.getDate() + "（" + WK[d.getDay()] + "）" + hh + ":" + mm; }
  var SVG_BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16l-2-2z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
  var SVG_LIVE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/></svg>';
  var SVG_CARDS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="12" height="15" rx="2"/><path d="M8 6V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2"/></svg>';
  var SVG_LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function renderTab() {
    var el = document.getElementById("screen-live"); if (!el) return;
    clearInterval(cdTab); cdTab = null;
    var r = (info && info.room) || {}, live = r.status === "live", nx = r.next && r.next.at > Date.now() ? r.next : null, pin = r.pin && (!r.pin.endsAt || r.pin.endsAt > Date.now()) ? r.pin : null, rem = !!remindGet();
    var h = '<div class="lt-head"><div class="lt-ttl">LIVE</div><button type="button" class="lt-chip" data-lt="lucky">' + SVG_CARDS + esc(T("每日抽卡", "Daily draw")) + '</button></div><div class="lt-hero"><div class="lt-pv" aria-hidden="true"></div>';
    if (live) {
      h += '<div class="lt-tags"><span class="lt-pill red">LIVE</span><span class="lt-pill">' + esc(fmt(info.viewers || 0) + T(" 人在看", " watching")) + '</span></div>' +
        '<div class="lt-host"><img src="assets/images/avatar.jpg" alt="">' + T("成晞 Chance", "CHANCE") + '</div>' +
        '<div class="lt-big">' + esc(r.title || T("成晞 Chance 正在直播", "Chance is live")) + '</div>' +
        '<div class="lt-sub">' + esc(T("愛心 " + fmt(r.hearts || 0) + "・留言 " + fmt(r.msgs || 0), fmt(r.hearts || 0) + " hearts · " + fmt(r.msgs || 0) + " comments")) + '</div>' +
        '<div class="lt-btns"><button type="button" class="lt-btn r" data-lt="watch">' + SVG_LIVE + esc(T("進入直播", "Watch live")) + '</button>' + (pin && pin.kind !== "link" ? '<button type="button" class="lt-btn o" data-lt="watch">' + esc(pin.kind === "gift" ? T("送禮中", "Gifts") : T("搶購中", "On sale")) + '</button>' : "") + '</div>';
    } else {
      h += '<div class="lt-tags"><span class="lt-pill">' + esc(r.status === "ended" && !nx ? T("直播已結束", "Live ended") : T("下一場直播", "Next live")) + '</span></div>';
      if (nx) h += '<div class="lt-date">' + esc(fmtNext(nx.at)) + '</div><div class="lt-sub">' + esc(nx.sub || nx.title || "") + '</div><div class="lt-cd" data-at="' + nx.at + '"></div>';
      else h += '<div class="lt-big">' + esc(r.status === "ended" ? T("謝謝你來看直播", "Thanks for watching") : T("下一場直播時間還沒公布", "Next live not scheduled yet")) + '</div><div class="lt-sub">' + esc(T("先開提醒，Chance 一開播就會通知你。", "Turn on the reminder and we'll tell you when Chance goes live.")) + '</div>';
      h += '<div class="lt-btns"><button type="button" class="lt-btn ' + (rem ? "on" : "w") + '" data-lt="remind">' + SVG_BELL + esc(rem ? T("已開提醒（再按取消）", "Reminder on (tap to cancel)") : T("開播時提醒我", "Remind me when live")) + '</button></div>';
    }
    if (TESTPG) h += '<div class="lt-btns"><button type="button" class="lt-btn o" style="flex:1" data-lt="demo">' + SVG_LIVE + esc(T("看示範直播", "Try the demo live")) + '</button></div>';
    h += '</div>';
    h += tabPtsHtml(); ptsMe();   /* L27：我的點數 */
    var rs = resAll();   /* V2-15：你搶到的（還沒付款） */
    if (rs.length) {
      var pb = r.payBy || 0;
      h += '<div class="lt-res"><h4>' + esc(T("你搶到的", "Saved for you")) + '</h4><p>' + esc(pb ? T("請在 " + hhmm(pb) + " 前付款，時間到沒付會自動釋出。", "Please pay before " + hhmm(pb) + " or it will be released.") : live ? T("已經幫你保留。直播結束後 30 分鐘內付款就可以。", "Saved for you. Pay within 30 minutes after the live ends.") : T("已經幫你保留，請盡快付款。", "Saved for you. Please pay soon.")) + '</p>' +
        rs.map(function (x) { return '<div class="lt-res-r"><div><b>' + esc(x.title) + '</b>NT$' + resPrice(x) + '</div><button type="button" class="lt-btn w" data-lt="payres" data-rid="' + esc(x.rid) + '">' + esc(T("去付款", "Pay")) + '</button></div>'; }).join("") + '</div>';
      resSync(function (ch) { if (ch && onTab()) renderTab(); });
    }
    /* L26：直播裡可以做什麼（只是說明，不能按） */
    var LI = { chat: '<path d="M5 5.5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 3v-3H5a1 1 0 01-1-1v-9a1 1 0 011-1z"/>', heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.6 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z"/>', bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z"/>' };
    h += '<div class="lt-sec">' + esc(T("直播裡可以做什麼", "In the live")) + '</div><div class="lt-list">' + [["chat", T("留言聊天", "Chat")], ["heart", T("按愛心", "Send hearts")], ["bolt", T("搶直播限定價", "Live-only prices")]].filter(function (x) { return !LIVE_OFF || x[0] !== "bolt"; }).map(function (x) { return '<div class="lt-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + LI[x[0]] + '</svg>' + esc(x[1]) + '</div>'; }).join("") + '</div>';
    h += '<div class="lt-note">' + SVG_LOCK + esc(T("SIGNAL 會員專屬", "For SIGNAL members")) + '</div>';
    el.innerHTML = h;
    var cd = el.querySelector(".lt-cd");
    if (cd) { var at = Number(cd.getAttribute("data-at")), tick = function () { var ms = Math.max(0, at - Date.now()), d = Math.floor(ms / 864e5), hh = Math.floor(ms % 864e5 / 36e5), mm = Math.floor(ms % 36e5 / 6e4), ss = Math.floor(ms % 6e4 / 1e3), p = function (n) { return (n < 10 ? "0" : "") + n; };
        cd.innerHTML = [[p(d), T("天", "d")], [p(hh), T("時", "h")], [p(mm), T("分", "m")], [p(ss), T("秒", "s")]].map(function (x) { return '<div class="lt-u"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join("");
        if (ms <= 0) { clearInterval(cdTab); pollInfo(); } }; tick(); cdTab = setInterval(function () { if (!onTab()) { clearInterval(cdTab); return; } tick(); }, 1000); }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#screen-live [data-lt]"); if (!b) return;
    var a = b.getAttribute("data-lt");
    if (a === "demo") { open("demo"); return; }
    if (a === "lucky") { if (window.skyGo) window.skyGo("lucky"); return; }
    if (a === "payres") { var pr = resAll().filter(function (x) { return x.rid === b.getAttribute("data-rid"); })[0]; if (pr) payRes(pr); return; }
    if (a === "watch") { var w = who(); if (!w || !w.ok || !w.code) { banner("lv-lock", T("直播是給 SIGNAL 會員看的", "This live is for SIGNAL members"), T("有 SIGNAL 私訊頻道（或全解鎖方案）就能看。", "Join the SIGNAL channel (or the full unlock plan) to watch."), 4200); return; } open(); return; }
    if (a === "remind") {
      if (remindGet()) { remindSet(""); banner("lv-remind", T("已取消提醒", "Reminder off"), "", 2200); }
      else { remindSet("on"); banner("lv-remind", T("開播時會提醒你", "We'll remind you"), T("App 開著的時候，Chance 一開播就會跳通知。", "While the app is open, you'll get a notice the moment Chance goes live."), 3600); }
      renderTab();
    }
  });
  window.skyLiveTab = { render: function () { renderTab(); pollInfo(); } };
  /* 只給測試站：不用後台鑰匙也能看 LIVE 分頁不同狀態的樣子（只改這支手機的畫面） */
  if (/test-v2/.test(location.pathname)) window.skyLiveTab.preview = function (room) { info = { ok: true, viewers: room.viewers || 0, room: room }; clearTimeout(infoT); renderTab(); return "ok"; };
  function boot() {
    document.body.appendChild(root); document.body.appendChild(entry);
    var sm = document.getElementById("screen-mood");   /* 換分頁時入口馬上跟著出現／消失 */
    if (sm && window.MutationObserver) new MutationObserver(function () { paintEntry(); if (onSignal()) pollInfo(); }).observe(sm, { attributes: true, attributeFilter: ["class"] });
    pollInfo();
    document.addEventListener("visibilitychange", function () { if (!document.hidden) pollInfo(); });   /* V2-14：回到 App 時馬上更新開播狀態 */
    var lt = /(?:^#|&)livetest=(\d+)/.exec(location.hash);   /* 只給測試：#livetest=N（見 test-v2.html 的 skyLiveTestLogin） */
    if (lt) { try { if (window.skyLiveTestLogin) window.skyLiveTestLogin(lt[1]); } catch (e) {} try { history.replaceState(history.state, "", location.pathname + location.search + "#live"); } catch (e) {} }
    if (/(^#|&)live\b/.test(location.hash)) { if (LIVE_OFF) { if (window.skyGo) setTimeout(function () { window.skyGo("live"); }, 0); } else open(); }   /* #live：這一頁沒有真的直播就先到 LIVE 分頁 */
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  window.skyLive = { open: open, close: function () { close(true); } };
  /* 只給測試頁：檢查畫面用的遙控，都在示範直播裡，不會送到後台。
     skyLive.previewBL() 打開示範；之後 previewBL("shout")／("read")／("guest")／("cut")／("back")／("end")… */
  if (TESTPG) window.skyLive.previewBL = function (what, arg) {
    if (!what) { if (opened) close(true); open("demo"); return "ok"; }
    if (!opened || !pv) return "先打開示範";
    if (what === "cut") { video.playbackRate = 0; return "ok"; }   /* 畫面停住（等兩三秒會跳出「畫面中斷」） */
    if (what === "back") { video.playbackRate = 1; return "ok"; }
    var nm = PV_NAMES[(Math.random() * PV_NAMES.length) | 0];
    if (what === "gift") { var g = giftOf(arg || "crown") || cat.gifts[0]; onGave({ id: "pv" + Date.now(), n: nm, gift: g.id, kind: g.kind, fx: g.fx, badge: 1 + (Math.random() * 3 | 0) }); pvBoardAdd(nm, g.pts, 1 + (Math.random() * 3 | 0)); return "ok"; }
    if (what === "shout") { var t = tierOf(arg || 2) || cat.shouts[0], id = "pv" + Date.now(); onShout({ id: id, n: nm, x: T("今天的聲音好溫柔，可以再唱一次副歌嗎？", "Your voice is so soft tonight. Could you sing the chorus once more?"), tier: t.tier, sec: t.sec, badge: 3, at: Date.now() }); pvBoardAdd(nm, t.pts, 3); window.skyLive._lastShout = id; return id; }
    if (what === "read") { onShoutRead({ id: arg || window.skyLive._lastShout }); return "ok"; }
    if (what === "guest") { gptGuest(arg || "iris", 3); return "ok"; }   /* 12/20 GPT 版：別的觀眾連送三份 */
    if (what === "end") { room.status = "ended"; paintRoom(); return "ok"; }   /* 12/20：下播 → 結束畫面＋紀念卡 */
    if (what === "chat") { addMsg({ id: "pv" + Date.now(), n: nm, x: arg || "Chance 好帥！", badge: 1 + (Math.random() * 3 | 0) }); return "ok"; }
    if (what === "bal") { onBal({ balance: Number(arg) || 0, spent: pts.spent, badge: pts.badge }); return "ok"; }
    if (what === "err") { onErrCode({ code: arg || "no_points" }); return "ok"; }
    return "?";
  };
  /* 不用後台鑰匙也能看商品卡長怎樣（只改這支手機的畫面，不會送到後台） */
  if (/test-v2/.test(location.pathname)) window.skyLive.previewPin = function (p) { if (!room) return "先打開直播"; p = p || {}; p.id = p.id || "preview" + Date.now(); p.at = Date.now(); room.pin = p; paintOffer(); return "ok"; };
})();
