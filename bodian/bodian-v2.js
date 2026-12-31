// 波点音乐轻量版 v1（圈X）
// 转自 yang7758258/ohhh_QL-Script bodian_music_daily.py 的普通奖励部分（Mist）。
// 只做不需要广告取票模板的：签到普通 / 宝箱普通 / 听歌上报+普通 / 吃饭普通 / 抽奖免费次数 / 摇钱树签到浇水。
// 广告升级链、视频、翻卡、吃饭补领、摇钱树广告得水全部跳过（需 Frida 模板，手机跑不了）。
// 凭据复用探针的 $prefs 键，只存本机，日志不露全值。
console.log("[bodian] v2-qx start");
// [arg] 通知开关（面板 #notify=）：抓取时写入 $prefs "bodian_notify"，定时任务读它决定是否弹通知；默认开，抓取成功通知不受影响
var __isCapture = (typeof $request !== "undefined" && $request && $request.url);
var __notifyOn = (function () {
  try {
    if (__isCapture && typeof $argument === "string" && typeof $prefs !== "undefined") {
      var m = $argument.match(/(?:^|&)notify=(true|false)(?:&|$)/);
      if (m) $prefs.setValueForKey(m[1], "bodian_notify");
    }
    return typeof $prefs === "undefined" || $prefs.valueForKey("bodian_notify") !== "false";
  } catch (e) { return true; }
})();
var __taskNotify = function (t, s, b, o) { if (__notifyOn) $notify(t, s, b, o); else console.log("[notify-off] " + [t, s, b].filter(Boolean).join(" ")); };

var CRED_KEY = "bodian_probe_cred";
var TREE_KEY = "bodian_probe_tree";
var gained = 0, notes = [];

function hget(h, n) { if (!h) return ""; n = n.toLowerCase(); for (var k in h) if (k.toLowerCase() === n) return String(h[k] || ""); return ""; }
function parseQuery(u) { var q = {}, i = u.indexOf("?"); if (i < 0) return q; u.slice(i + 1).split("&").forEach(function (p) { var j = p.indexOf("="); if (j > 0) { try { q[decodeURIComponent(p.slice(0, j))] = decodeURIComponent(p.slice(j + 1)); } catch (e) { q[p.slice(0, j)] = p.slice(j + 1); } } }); return q; }
function parseCookie(s) { var c = {}; String(s || "").split(";").forEach(function (p) { var j = p.indexOf("="); if (j > 0) c[p.slice(0, j).trim()] = p.slice(j + 1).trim(); }); return c; }
function yn(v) { return v ? "yes(len=" + String(v).length + ")" : "no"; }
function load(k) { try { return JSON.parse($prefs.valueForKey(k) || "null"); } catch (e) { return null; } }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function log(s) { console.log("[bodian] v1-qx " + s); }
function note(s) { notes.push(s); log(s); }

// ---- MD5（听歌上报签名用）----
function md5cycle(x, k) {
  var a = x[0], b = x[1], c = x[2], d = x[3];
  function ff(a, b, c, d, x, s, t) { a = (a + (b & c | ~b & d) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  function gg(a, b, c, d, x, s, t) { a = (a + (b & d | c & ~d) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  function hh(a, b, c, d, x, s, t) { a = (a + (b ^ c ^ d) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  function ii(a, b, c, d, x, s, t) { a = (a + (c ^ (b | ~d)) + x + t) | 0; return ((a << s) | (a >>> (32 - s))) + b | 0; }
  a = ff(a, b, c, d, k[0], 7, -680876936); d = ff(d, a, b, c, k[1], 12, -389564586); c = ff(c, d, a, b, k[2], 17, 606105819); b = ff(b, c, d, a, k[3], 22, -1044525330);
  a = ff(a, b, c, d, k[4], 7, -176418897); d = ff(d, a, b, c, k[5], 12, 1200080426); c = ff(c, d, a, b, k[6], 17, -1473231341); b = ff(b, c, d, a, k[7], 22, -45705983);
  a = ff(a, b, c, d, k[8], 7, 1770035416); d = ff(d, a, b, c, k[9], 12, -1958414417); c = ff(c, d, a, b, k[10], 17, -42063); b = ff(b, c, d, a, k[11], 22, -1990404162);
  a = ff(a, b, c, d, k[12], 7, 1804603682); d = ff(d, a, b, c, k[13], 12, -40341101); c = ff(c, d, a, b, k[14], 17, -1502002290); b = ff(b, c, d, a, k[15], 22, 1236535329);
  a = gg(a, b, c, d, k[1], 5, -165796510); d = gg(d, a, b, c, k[6], 9, -1069501632); c = gg(c, d, a, b, k[11], 14, 643717713); b = gg(b, c, d, a, k[0], 20, -373897302);
  a = gg(a, b, c, d, k[5], 5, -701558691); d = gg(d, a, b, c, k[10], 9, 38016083); c = gg(c, d, a, b, k[15], 14, -660478335); b = gg(b, c, d, a, k[4], 20, -405537848);
  a = gg(a, b, c, d, k[9], 5, 568446438); d = gg(d, a, b, c, k[14], 9, -1019803690); c = gg(c, d, a, b, k[3], 14, -187363961); b = gg(b, c, d, a, k[8], 20, 1163531501);
  a = gg(a, b, c, d, k[13], 5, -1444681467); d = gg(d, a, b, c, k[2], 9, -51403784); c = gg(c, d, a, b, k[7], 14, 1735328473); b = gg(b, c, d, a, k[12], 20, -1926607734);
  a = hh(a, b, c, d, k[5], 4, -378558); d = hh(d, a, b, c, k[8], 11, -2022574463); c = hh(c, d, a, b, k[11], 16, 1839030562); b = hh(b, c, d, a, k[14], 23, -35309556);
  a = hh(a, b, c, d, k[1], 4, -1530992060); d = hh(d, a, b, c, k[4], 11, 1272893353); c = hh(c, d, a, b, k[7], 16, -155497632); b = hh(b, c, d, a, k[10], 23, -1094730640);
  a = hh(a, b, c, d, k[13], 4, 681279174); d = hh(d, a, b, c, k[0], 11, -358537222); c = hh(c, d, a, b, k[3], 16, -722521979); b = hh(b, c, d, a, k[6], 23, 76029189);
  a = hh(a, b, c, d, k[9], 4, -640364487); d = hh(d, a, b, c, k[12], 11, -421815835); c = hh(c, d, a, b, k[15], 16, 530742520); b = hh(b, c, d, a, k[2], 23, -995338651);
  a = ii(a, b, c, d, k[0], 6, -198630844); d = ii(d, a, b, c, k[7], 10, 1126891415); c = ii(c, d, a, b, k[14], 15, -1416354905); b = ii(b, c, d, a, k[5], 21, -57434055);
  a = ii(a, b, c, d, k[12], 6, 1700485571); d = ii(d, a, b, c, k[3], 10, -1894986606); c = ii(c, d, a, b, k[10], 15, -1051523); b = ii(b, c, d, a, k[1], 21, -2054922799);
  a = ii(a, b, c, d, k[8], 6, 1873313359); d = ii(d, a, b, c, k[15], 10, -30611744); c = ii(c, d, a, b, k[6], 15, -1560198380); b = ii(b, c, d, a, k[13], 21, 1309151649);
  a = ii(a, b, c, d, k[4], 6, -145523070); d = ii(d, a, b, c, k[11], 10, -1120210379); c = ii(c, d, a, b, k[2], 15, 718787259); b = ii(b, c, d, a, k[9], 21, -343485551);
  x[0] = (x[0] + a) | 0; x[1] = (x[1] + b) | 0; x[2] = (x[2] + c) | 0; x[3] = (x[3] + d) | 0;
}
function md5(s) {
  var bytes = unescape(encodeURIComponent(s)), n = bytes.length, state = [1732584193, -271733879, -1732584194, 271733878], i, k = [];
  for (i = 64; i <= bytes.length; i += 64) {
    for (var j = 0; j < 16; j++) k[j] = bytes.charCodeAt(i - 64 + j * 4) | (bytes.charCodeAt(i - 63 + j * 4) << 8) | (bytes.charCodeAt(i - 62 + j * 4) << 16) | (bytes.charCodeAt(i - 61 + j * 4) << 24);
    md5cycle(state, k);
  }
  bytes = bytes.slice(i - 64);
  var tail = new Array(16).fill(0);
  for (i = 0; i < bytes.length; i++) tail[i >> 2] |= bytes.charCodeAt(i) << ((i % 4) << 3);
  tail[i >> 2] |= 0x80 << ((i % 4) << 3);
  if (i > 55) { md5cycle(state, tail); tail = new Array(16).fill(0); }
  tail[14] = n * 8; md5cycle(state, tail);
  return state.map(function (v) { var h = ""; for (var j = 0; j < 4; j++) h += ("0" + ((v >> (j * 8)) & 255).toString(16)).slice(-2); return h; }).join("");
}

if (typeof $request !== "undefined" && $request && $request.url) {
  // ---- 抓取模式（同探针，复用已存凭据）----
  var url = $request.url, headers = $request.headers || {};
  var host = (url.match(/^https?:\/\/([^\/]+)/) || [])[1] || "";
  var path = url.replace(/^https?:\/\/[^\/]+/, "").split("?")[0];
  var q = parseQuery(url), ck = parseCookie(hget(headers, "Cookie")), body = {};
  try { body = JSON.parse($request.body || "{}") || {}; } catch (e) { body = {}; }
  if (host === "apibodiangame.kuwo.cn") {
    var openid = hget(headers, "X-GOpen-Id"), skey = hget(headers, "X-GOpen-Session-Key");
    log("tree capture path=" + path + " openid=" + yn(openid) + " sessionKey=" + yn(skey));
    if (openid && skey) {
      var oldT = load(TREE_KEY);
      $prefs.setValueForKey(JSON.stringify({ openid: openid, session_key: skey, cookie: hget(headers, "Cookie"), updated: Date.now() }), TREE_KEY);
      if (!oldT || oldT.session_key !== skey) $notify("波点音乐", "摇钱树会话已更新 ✅", "只存本机");
    }
    $done({});
  } else {
    var uid = q.uid || ck.uid || (body.uid != null ? String(body.uid) : "");
    var token = q.token || ck.token || ck.h5_token || "";
    var payload = hget(headers, "payload"), kwflag = body.kwflag || "";
    log("capture path=" + path + " uid=" + yn(uid) + " token=" + yn(token) + " payload=" + yn(payload) + " kwflag=" + yn(kwflag));
    if (uid && token) {
      var old = load(CRED_KEY) || {};
      var cred = { uid: uid, token: token, payload: payload || old.payload || "", kwflag: kwflag || old.kwflag || "", cookie: hget(headers, "Cookie") || old.cookie || "", updated: Date.now() };
      $prefs.setValueForKey(JSON.stringify(cred), CRED_KEY);
      if (old.token !== token || (!old.kwflag && cred.kwflag)) $notify("波点音乐", "凭据已更新 ✅", "uid/token" + (cred.payload ? "/payload" : "") + (cred.kwflag ? "/kwflag" : "（还缺 kwflag，进赚钱页点一次签到/宝箱）"));
    }
    $done({});
  }
} else {
  // ---- 任务模式 ----
  var C = load(CRED_KEY), T = load(TREE_KEY);
  if (!C || !C.uid || !C.token) {
    log("no cred, skip"); __taskNotify("波点音乐", "还没抓到凭据 ❌", "打开波点赚钱页停留几秒再跑"); $done();
  } else {
    log("cred uid=" + yn(C.uid) + " token=" + yn(C.token) + " payload=" + yn(C.payload) + " kwflag=" + yn(C.kwflag) + " tree=" + (T ? "yes" : "no"));
    run().then(function () {
      log("done gained=" + gained);
      __taskNotify("波点音乐轻量版", "本轮金币 +" + gained, notes.join("；").slice(0, 180) || "无可领");
      $done();
    }).catch(function (e) {
      log("error " + String(e && e.message || e).slice(0, 160));
      __taskNotify("波点音乐轻量版", "运行异常 ❌", String(e && e.message || e).slice(0, 120));
      $done();
    });
  }

  function h5(method, path, extra, body) {
    var now = Date.now();
    var qs = { uid: C.uid, token: C.token, platform: "ip", _t: now, timestamp: now };
    if (extra) for (var k in extra) qs[k] = extra[k];
    var keys = method === "GET" ? Object.keys(qs) : ["uid", "token", "timestamp"];
    var u = "https://bd-api.kuwo.cn" + path + "?" + keys.map(function (k) { return k + "=" + encodeURIComponent(qs[k]); }).join("&");
    var opt = { url: u, method: method, headers: { payload: C.payload || "" } };
    if (method !== "GET") { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body || {}); }
    return $task.fetch(opt).then(function (r) {
      try { return JSON.parse(r.body || "{}"); } catch (e) { return { code: r.statusCode, msg: String(r.body || "").slice(0, 80) }; }
    });
  }
  function doTask(body) { return h5("POST", "/api/advert/earning/h5/doTask", null, body).then(function (r) { return sleep(3500).then(function () { return r; }); }); }
  function base(taskType, id) { return { taskType: taskType, id: id, token: "", rewardType: 0, isTest: false, isExt: false, kwflag: C.kwflag || "", uid: /^\d+$/.test(C.uid) ? parseInt(C.uid, 10) : C.uid, platform: "ip", _t: Date.now() }; }
  function goldOf(d) { var g = parseInt((d && d.gold) || 0, 10); return isNaN(g) ? 0 : g; }

  function appPayload() {
    try {
      var raw = atob(C.payload), key = "bd2025@", s = "";
      for (var i = 0; i < raw.length; i++) s += String.fromCharCode(raw.charCodeAt(i) ^ key.charCodeAt(i % key.length));
      var j = JSON.parse(s);
      var app = { devId: j.devid || j.devId, ver: j.ver || "6.0.8", plat: j.platform || "ip", net: j.net || "wifi", channel: j.channel || "appstore", qimei36: j.qimei36, ultraHD: 1, h265supported: 1, svrVer: j.svrVer || 25, currentOsVersion: 16 };
      var b = JSON.stringify(app), o = "";
      for (var i2 = 0; i2 < b.length; i2++) o += String.fromCharCode(b.charCodeAt(i2) ^ key.charCodeAt(i2 % key.length));
      return btoa(o);
    } catch (e) { return ""; }
  }
  function listenReport(iid) {
    var ap = appPayload(); if (!ap) return Promise.resolve({ code: -1, msg: "payload derive fail" });
    var path = "/api/advert/earning/app/listen/report", ts = String(Date.now());
    var params = [["uid", C.uid], ["token", C.token], ["timestamp", ts], ["id", String(iid)]];
    var canon = params.map(function (p) { return p[0] + p[1]; }).join("");
    var sign = md5("kuwotest" + canon.split("").sort().join("") + path);
    params.push(["sign", sign]);
    var u = "https://bd-api.kuwo.cn" + path + "?" + params.map(function (p) { return p[0] + "=" + encodeURIComponent(p[1]); }).join("&");
    return $task.fetch({ url: u, method: "GET", headers: { payload: ap, "user-agent": "Dart/3.11 (dart:io)", "api-ver": "application/json", "content-type": "application/json" }, body: "null" })
      .then(function (r) { try { return JSON.parse(r.body || "{}"); } catch (e) { return { code: r.statusCode }; } });
  }

  function treeCall(name, data) {
    var ms = Date.now(), ts = String(Math.round(ms / 1000));
    var opt = parseCookie(T.cookie || "")["x-gopen-game-opt-ver"] || "";
    var headers = { "Content-Type": "application/json", "Accept": "application/json", "X-GOpen-App-Id": "190000003", "X-GOpen-Id": T.openid, "X-GOpen-Ts": ts, "X-GOpen-Session-Key": T.session_key, "x-gopen-game-opt-ver": opt };
    var bodyStr = JSON.stringify(data || {});
    var canonH = Object.keys(headers).filter(function (k) { return k.toLowerCase().indexOf("x-gopen-") === 0; })
      .map(function (k) { return k.toLowerCase() + ":" + headers[k]; }).sort().join("\n");
    var canon = ["POST", "application/json", "application/json", bodyStr, canonH, "/game_tree.Api/" + name + "?t=" + ms].join("\n");
    var keyB64 = T.session_key.replace(/-/g, "+").replace(/_/g, "/");
    while (keyB64.length % 4) keyB64 += "=";
    var rawKey = atob(keyB64), keyBytes = new Uint8Array(rawKey.length);
    for (var i = 0; i < rawKey.length; i++) keyBytes[i] = rawKey.charCodeAt(i);
    return crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
      .then(function (k) { return crypto.subtle.sign("HMAC", k, new TextEncoder().encode(canon)); })
      .then(function (sig) {
        headers["X-GOpen-Sign"] = Array.from(new Uint8Array(sig)).map(function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
        headers["Origin"] = "https://bodiangame.kuwo.cn";
        headers["Referer"] = "https://bodiangame.kuwo.cn/tmegames/moneytree_bodian/index.html";
        headers["Cookie"] = T.cookie || "";
        return $task.fetch({ url: "https://apibodiangame.kuwo.cn/game_tree.Api/" + name + "?t=" + ms, method: "POST", headers: headers, body: bodyStr });
      }).then(function (r) { try { return JSON.parse(r.body || "{}"); } catch (e) { return { code: r.statusCode }; } });
  }

  async function runTree() {
    if (!T || !T.openid || !T.session_key) { note("摇钱树无会话跳过"); return; }
    try {
      var assets = await treeCall("Assets", {});
      var water = "?"; (assets.assets || []).forEach(function (x) { if (x.assetId === "837") water = x.assetNum; });
      log("tree water=" + water);
      var si = await treeCall("SignInState", {});
      var wd = new Date().getDay() || 7, day = null;
      (si.signInS || []).forEach(function (x) { if (parseInt(x.weekDay, 10) === wd) day = x; });
      if (day && parseInt(day.type, 10) === 0) {
        var sr = await treeCall("SignIn", { type: 1, weekDay: wd, rewardId: day.poolInfo && day.poolInfo.rewardId, ad: null });
        note("摇钱树签到" + (sr && sr.code == null ? "成功" : "未成功"));
        await sleep(2000);
      } else note("摇钱树今日已签");
      var sg = await treeCall("StageGet", {});
      if (sg && sg.getStageIds) note("摇钱树阶段奖励+" + (sg.waterCnt || "?") + "水");
      var done = 0;
      for (var step = 0; step < 20; step++) {
        var av = await treeCall("Assets", {}), avail = 0;
        (av.assets || []).forEach(function (x) { if (x.assetId === "837") avail = parseInt(x.assetNum, 10) || 0; });
        if (avail <= 0) break;
        var tk = await treeCall("Ticket", {});
        if (!tk || !tk.tid) break;
        var r = await treeCall("WateringSelf", { tid: tk.tid, water_every: Math.min(100, avail), novice_guide: 0, logic_version: 2 });
        if (!r || r.waterUseCnt == null || parseInt(r.waterUseCnt, 10) <= 0) break;
        done += parseInt(r.waterUseCnt, 10);
        await sleep(1200);
      }
      if (done) note("摇钱树浇水" + done + "滴");
      var pool = await treeCall("WaterPoolGet", { getType: 1, logicVersion: 2 });
      if (pool && pool.waterCnt != null) note("水面池+" + pool.waterCnt + "水");
    } catch (e) { note("摇钱树异常:" + String(e && e.message || e).slice(0, 60)); }
  }

  async function run() {
    var home = await h5("GET", "/api/advert/earning/h5/home", { refresh: "1" });
    var bal0 = home.data && home.data.userInfo && home.data.userInfo.balance;
    log("balance before=" + bal0 + " code=" + home.code);
    if (home.code !== 200) { note("凭据失效 code=" + home.code + "，重进赚钱页抓"); return; }

    // 签到普通
    try {
      var j = await h5("GET", "/api/advert/earning/h5/task/info", { taskType: "sign" });
      var info = j.data || {}, today = parseInt(info.todayOfCycle || 1, 10), target = null;
      (info.list || []).forEach(function (x) { if (parseInt(x.stage, 10) === today) target = x; });
      if (!target) note("签到档位未找到");
      else if (String(target.status) === "4") note("签到今日已领");
      else {
        var b = base("sign", target.id); b.mergedAward = false;
        var r = await doTask(b);
        if (r.code === 200) { gained += goldOf(r.data); note("签到成功连" + ((r.data || {}).conDay || "?") + "天"); }
        else note("签到失败:" + String(r.msg || r.code).slice(0, 40));
      }
    } catch (e) { note("签到异常"); }

    // 宝箱普通
    try {
      var rb = await doTask({ isTest: false, taskType: "floatBox", id: 0, rewardType: 0, kwflag: C.kwflag || "", uid: /^\d+$/.test(C.uid) ? parseInt(C.uid, 10) : C.uid, platform: "ip", _t: Date.now() });
      if (rb.code === 200) { gained += goldOf(rb.data); note("宝箱+" + goldOf(rb.data)); }
      else note("宝箱:" + String(rb.msg || rb.code).slice(0, 40));
    } catch (e) { note("宝箱异常"); }

    // 听歌
    try {
      var jl = await h5("GET", "/api/advert/earning/h5/task/info", { taskType: "listen" });
      var arr = (jl.data || {}).list || [], claimed = 0;
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (String(it.status) === "4") continue;
        if (String(it.status) === "2") {
          var rr = await listenReport(it.id);
          log("listen report id=" + it.id + " code=" + rr.code);
          if (rr.code !== 200) { note("听歌上报失败"); break; }
          await sleep(2500);
        }
        var bl = base("listen", it.id); bl.type = "listen";
        var rl = await doTask(bl);
        if (rl.code === 200) { claimed++; gained += goldOf(rl.data); }
        else log("listen claim id=" + it.id + " msg=" + String(rl.msg || rl.code).slice(0, 40));
      }
      note("听歌新领" + claimed + "档");
    } catch (e) { note("听歌异常"); }

    // 吃饭普通（status=3；5=广告补领跳过，2=未到时间）
    try {
      var jd = await h5("GET", "/api/advert/earning/h5/task/info", { taskType: "dineEarnMoney" });
      var di = jd.data || {}, groups = [["dineCheckIn", di.list || []], ["conDine", di.conRewardTaskItems || []]], dc = 0;
      for (var g = 0; g < groups.length; g++) {
        for (var i2 = 0; i2 < groups[g][1].length; i2++) {
          var dit = groups[g][1][i2];
          if (String(dit.status) !== "3") continue;
          var bd = base("dineEarnMoney", dit.id); bd.subTaskType = groups[g][0];
          var rd = await doTask(bd);
          if (rd.code === 200) { dc++; gained += goldOf(rd.data); }
          else log("dine claim msg=" + String(rd.msg || rd.code).slice(0, 40));
        }
      }
      note("吃饭新领" + dc + "次");
    } catch (e) { note("吃饭异常"); }

    // 抽奖免费次数
    try {
      for (var n = 0; n < 5; n++) {
        var jn = await h5("GET", "/api/advert/earning/h5/task/info", { taskType: "dailyLottery" });
        var ni = jn.data || {};
        log("lottery nums=" + ni.ulotterynums + " mode=" + ni.code);
        if (ni.code !== "free" || parseInt(ni.ulotterynums || 0, 10) <= 0) break;
        var bn = base("dailyLottery", 0); bn.type = "free";
        var rn = await doTask(bn);
        if (rn.code === 200) { gained += goldOf(rn.data); note("抽奖免费+" + goldOf(rn.data)); }
        else { note("抽奖失败:" + String(rn.msg || rn.code).slice(0, 40)); break; }
      }
    } catch (e) { note("抽奖异常"); }

    await runTree();

    var home2 = await h5("GET", "/api/advert/earning/h5/home", { refresh: "1" });
    var bal1 = home2.data && home2.data.userInfo && home2.data.userInfo.balance;
    log("balance after=" + bal1);
    if (typeof bal0 === "number" && typeof bal1 === "number") gained = bal1 - bal0;
  }
}
